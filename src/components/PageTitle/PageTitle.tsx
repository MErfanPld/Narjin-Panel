import React from "react";

interface PageTitleProps {
  title: string;
}

const PageTitle: React.FC<PageTitleProps> = ({ title }) => {
  return (
    <h3 className="text-gray-900 text-lg font-bold leading-relaxed dark:text-white">{title}</h3>
  );
};

export default PageTitle;
