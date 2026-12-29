import React from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router";
import { LuCircleAlert, LuLogOut } from "react-icons/lu";
import { FaArrowLeft } from "react-icons/fa";

const Logout: React.FC = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleRedirectHome = () => {
    navigate("/home");
  };

  return (
    <div className="flex items-center justify-center px-1 pb-8 pt-2">
      <div className="w-full max-w-md">
        <div className="p-6 sm:p-8 bg-white dark:bg-gray-950 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm">
          {/* Icon */}
          <div className="flex justify-center mb-5">
            <div className="p-4 bg-amber-50 dark:bg-amber-900/30 rounded-2xl">
              <LuCircleAlert
                className="w-10 h-10 text-amber-500 dark:text-amber-400"
                strokeWidth={1.5}
              />
            </div>
          </div>

          {/* Content */}
          <div className="text-center mb-8">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
              خروج از حساب
            </h3>
            <p className="text-gray-500 dark:text-gray-400">
              آیا از خروج خود اطمینان دارید؟
            </p>
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-3.5 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-medium rounded-xl transition-colors duration-200 shadow-sm shadow-red-600/20 hover:shadow-red-600/30"
            >
              <LuLogOut className="w-4 h-4" />
              بله، خارج می‌شوم
            </button>

            <button
              onClick={handleRedirectHome}
              className="w-full flex items-center justify-center gap-2 px-4 py-3.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-900 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-200 font-medium rounded-xl transition-colors duration-200"
            >
              <FaArrowLeft className="w-4 h-4" />
              نه، بازگشت
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Logout;
