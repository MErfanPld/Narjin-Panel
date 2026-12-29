import React from "react";
import { useNavigate } from "react-router";
import Button from "../src/components/Button/Button";

const NotFound: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div dir="rtl" className="nr-auth-page flex min-h-dvh flex-col items-center justify-center px-4 py-6">
      <img src="/images/not-found.svg" alt="" className="mx-auto w-full max-w-[240px]" />
      <div className="nr-auth-card w-full max-w-sm p-5 text-center space-y-6">
        <h4 className="text-xl text-gray-700 font-medium mt-4 dark:text-white">
          صفحه مورد نظر یافت نشد!
        </h4>
        <Button variant="primary" onClick={() => navigate("/home")}>
          برگشت به خانه
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
