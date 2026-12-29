import React from "react";
import { useSidebar } from "../../context/SidebarContext";
import { MdClose, MdMenu } from "react-icons/md";

const SidebarToggleButton: React.FC = () => {
  const { isSidebarOpen, toggleSidebar } = useSidebar();

  return (
    <button
      onClick={toggleSidebar}
      type="button" className="grid size-9 place-items-center rounded-xl text-2xl text-gray-700 transition hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
      aria-expanded={isSidebarOpen}
      aria-controls={isSidebarOpen ? "sidebar" : undefined}
      aria-label={isSidebarOpen ? "بستن منو" : "باز کردن منو"}
      id="sidebar-toggle"
    >
      {isSidebarOpen ? <MdClose /> : <MdMenu />}
    </button>
  );
};

export default SidebarToggleButton;
