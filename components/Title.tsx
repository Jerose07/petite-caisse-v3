interface TitleProps {
  children: React.ReactNode;
  className?: string;
}

const Title: React.FC<TitleProps> = ({ children, className }) => {
  return (
    <h1 className={`!text-black ${className || ''}`} style={{ color: 'black !important' }}>
      {children}
    </h1>
  );
};

export default Title;
