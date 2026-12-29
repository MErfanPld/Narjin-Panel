import React from "react";
import { BsArrowLeft } from "react-icons/bs";
import { useThemeColor } from "../../context/ThemeColor";

interface PageBarProps {
  title: string;
  handleClick?: () => void;
}

const PageBar: React.FC<PageBarProps> = ({ title, handleClick }) => {
  const { themeColor } = useThemeColor();

  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <span className={`text-${themeColor}-500 font-bold text-xl leading-relaxed dark:text-gray-100`}>
        {title}
      </span>
      {handleClick && (
        <button
          type="button" aria-label="بازگشت" className={`grid size-10 shrink-0 place-items-center rounded-xl border border-gray-200 bg-white text-${themeColor}-500 dark:border-gray-700 dark:bg-gray-800`}
          onClick={handleClick}
        >
          <BsArrowLeft size={25} />
        </button>
      )}
    </div>
  );
};

export default PageBar;
