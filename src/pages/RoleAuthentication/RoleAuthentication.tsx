import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router";
import { useUserType } from "../../context/UserTypeContext";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15, delayChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring" as const, stiffness: 300, damping: 24 },
  },
};

const RoleAuthentication = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedType, setSelectedType] = useState<"customer" | "owner" | null>(
    null,
  );
  const navigate = useNavigate();
  const { setUserType } = useUserType();

  const handleSelect = (type: "customer" | "owner") => {
    setSelectedType(type);
  };

  const handleConfirm = () => {
    if (!selectedType) return;
    setIsSubmitting(true);
    setUserType(selectedType);

    if (selectedType === "owner") {
      navigate("/create-business");
    } else {
      navigate("/random-code-input");
    }
  };

  return (
    <div className="nr-auth-page flex min-h-full flex-col items-center justify-center px-4 py-5">
      <div className="nr-auth-card flex justify-center items-center p-2 my-3">
        <img
          src="/images/logo-main.png"
          alt="Logo"
          className="size-20 object-contain rounded-2xl border border-primary-green-200"
        />
      </div>

      <motion.div
        initial="hidden"
        animate="visible"
        variants={containerVariants}
        className="w-full max-w-3xl"
      >
        <motion.div variants={itemVariants} className="text-center mb-6">
          <div className="inline-block p-4 bg-primary-green-100 dark:bg-gray-800 rounded-full mb-4">
            <svg
              className="w-12 h-12 text-primary-green-600 dark:text-primary-green-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-800 dark:text-white tracking-tight">
            انتخاب نقش کاربری
          </h1>
          <p className="text-gray-500 dark:text-gray-300 mt-2 text-sm">
            لطفاً نوع کاربری خود را انتخاب کنید
          </p>
          <div className="w-24 h-1 bg-primary-green-500 mx-auto mt-4 rounded-full" />
        </motion.div>

        <motion.div
          variants={containerVariants}
          className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6"
        >
          {/* Customer */}
          <motion.div
            variants={itemVariants}
            role="button"
            tabIndex={0}
            aria-pressed={selectedType === "customer"}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleSelect("customer"); } }}
            onClick={() => handleSelect("customer")}
            className={`relative rounded-2xl border-2 p-5 cursor-pointer shadow-sm hover:shadow-md transition-all duration-200 ${
              selectedType === "customer"
                ? "border-primary-green-500 bg-primary-green-100 dark:bg-gray-800"
                : "border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800"
            }`}
          >
            {selectedType === "customer" && (
              <div className="absolute -top-3 -right-3 bg-primary-green-600 text-white rounded-full p-1 shadow-lg">
                <svg
                  className="w-5 h-5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            )}
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 bg-blue-100 dark:bg-blue-900/40 rounded-full flex items-center justify-center mb-4">
                <svg
                  className="w-7 h-7 text-primary-green-600 dark:text-primary-green-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-800 dark:text-white">
                کاربر عادی
              </h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                ورود با کد کسب‌وکار و رزرو خدمات
              </p>
              <ul className="mt-3 text-right text-sm text-gray-600 dark:text-gray-300 space-y-1 w-full pr-4">
                <li>• ورود با کد اختصاصی سالن</li>
                <li>• مشاهده خدمات و پکیج‌ها</li>
                <li>• رزرو و پیگیری نوبت</li>
              </ul>
            </div>
          </motion.div>

          {/* Owner */}
          <motion.div
            variants={itemVariants}
            role="button"
            tabIndex={0}
            aria-pressed={selectedType === "owner"}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleSelect("owner"); } }}
            onClick={() => handleSelect("owner")}
            className={`relative rounded-2xl border-2 p-5 cursor-pointer shadow-sm hover:shadow-md transition-all duration-200 ${
              selectedType === "owner"
                ? "border-primary-green-500 bg-primary-green-100 dark:bg-gray-800"
                : "border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800"
            }`}
          >
            {selectedType === "owner" && (
              <div className="absolute -top-3 -right-3 bg-primary-green-600 text-white rounded-full p-1 shadow-lg">
                <svg
                  className="w-5 h-5"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
            )}
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 bg-indigo-100 dark:bg-indigo-900/40 rounded-full flex items-center justify-center mb-4">
                <svg
                  className="w-7 h-7 text-primary-green-600 dark:text-primary-green-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-800 dark:text-white">
                مالک کسب‌وکار
              </h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                ثبت سالن و پنل مدیریت
              </p>
              <ul className="mt-3 text-right text-sm text-gray-600 dark:text-gray-300 space-y-1 w-full pr-4">
                <li>• ثبت و مدیریت کسب‌وکار</li>
                <li>• مدیریت خدمات و آرایشگران</li>
                <li>• گزارش رزروها و درآمد</li>
              </ul>
            </div>
          </motion.div>
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="flex justify-center pb-8"
        >
          <button
            onClick={handleConfirm}
            disabled={!selectedType || isSubmitting}
            className={`relative w-full md:w-auto px-12 py-4 rounded-2xl font-bold text-white text-sm shadow-sm transition-all duration-200 ${
              selectedType
                ? "bg-primary-green-600 hover:bg-primary-green-700"
                : "bg-gray-300 dark:bg-gray-600 cursor-not-allowed"
            }`}
          >
            {isSubmitting ? "در حال انتقال..." : "تأیید و ادامه"}
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default RoleAuthentication;
