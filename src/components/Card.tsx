import React from "react";

interface CardProps {
  children: React.ReactNode;
}

const Card: React.FC<CardProps> = ({ children }) => {
  return (
    <div className="border rounded-2xl border-gray-300 p-4 text-p bg-white flex gap-1">
      {children}
    </div>
  );
};

export default Card;

//highlight ? "border-royal-light" : "",
//animateGradientBorder ? "gradient-border running shadow-md" : ""

// const [animateGradientBorder, setAnimateGradientBorder] = useState(false);

//   useEffect(() => {
//     if (highlight) {
//       setAnimateGradientBorder(true);

//       const timeout2 = setTimeout(() => {
//         setAnimateGradientBorder(false);
//       }, 5000);

//       return () => {
//         clearTimeout(timeout2);
//       };
//     }
//   }, [highlight]);
