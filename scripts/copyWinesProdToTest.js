const admin = require('firebase-admin');
const path = require('path');

const TOP_LEVEL_COLLECTIONS = ['wines', 'locations', 'sessions'];
const SESSION_SUBCOLLECTIONS = ['carts'];

function requiredEnv(name) {
  const v = process.env[name];
  if (!v) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return v;
}

function loadServiceAccount(p) {
  const resolved = path.isAbsolute(p) ? p : path.resolve(process.cwd(), p);
  // eslint-disable-next-line import/no-dynamic-require, global-require
  return require(resolved);
}

async function copyCollection({ fromDb, toDb, collectionPath, dryRun }) {
  const snapshot = await fromDb.collection(collectionPath).get();
  const docs = snapshot.docs;
  console.log(`Found ${docs.length} docs in PROD at '${collectionPath}'.`);

  if (dryRun) {
    console.log(`DRY_RUN=true, skip writing '${collectionPath}' to TEST.`);
    return { read: docs.length, written: 0 };
  }

  const BATCH_LIMIT = 400;
  let written = 0;

  for (let i = 0; i < docs.length; i += BATCH_LIMIT) {
    const batch = toDb.batch();
    const chunk = docs.slice(i, i + BATCH_LIMIT);

    for (const d of chunk) {
      const data = d.data();
      const ref = toDb.doc(`${collectionPath}/${d.id}`);
      batch.set(ref, data, { merge: true });
    }

    await batch.commit();
    written += chunk.length;
    console.log(`Copied ${written}/${docs.length} docs to TEST for '${collectionPath}'...`);
  }

  return { read: docs.length, written };
}

async function main() {
  const prodKeyPath = requiredEnv('FIREBASE_PROD_SERVICE_ACCOUNT_PATH');
  const testKeyPath = requiredEnv('FIREBASE_TEST_SERVICE_ACCOUNT_PATH');
  const dryRun = String(process.env.DRY_RUN || '').toLowerCase() === 'true';

  const prodApp = admin.initializeApp(
    { credential: admin.credential.cert(loadServiceAccount(prodKeyPath)) },
    'prod'
  );
  const testApp = admin.initializeApp(
    { credential: admin.credential.cert(loadServiceAccount(testKeyPath)) },
    'test'
  );

  const prodDb = prodApp.firestore();
  const testDb = testApp.firestore();

  console.log(`Starting copy PROD -> TEST. dryRun=${dryRun}`);

  for (const col of TOP_LEVEL_COLLECTIONS) {
    await copyCollection({ fromDb: prodDb, toDb: testDb, collectionPath: col, dryRun });

    // Copy sessions subcollections (carts) for each session
    if (col === 'sessions') {
      const sessionsSnapshot = await prodDb.collection('sessions').get();
      const sessionDocs = sessionsSnapshot.docs;
      console.log(`Copying subcollections for ${sessionDocs.length} sessions...`);

      for (const sessionDoc of sessionDocs) {
        for (const sub of SESSION_SUBCOLLECTIONS) {
          const subPath = `sessions/${sessionDoc.id}/${sub}`;
          await copyCollection({ fromDb: prodDb, toDb: testDb, collectionPath: subPath, dryRun });
        }
      }
    }
  }

  console.log('Done copying Firestore data (wines, locations, sessions, carts).');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
