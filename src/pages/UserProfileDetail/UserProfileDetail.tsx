import React, { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useGetUsers } from "../../hooks/users/useGetUsers";
import Dots from "../../components/Dots/Dots";
import { FaPen, FaTrash, FaUser } from "react-icons/fa";
import { useThemeColor } from "../../context/ThemeColor";
import CustomModal from "../../components/CustomModal/CustomModal";
import { useRemoveUser } from "../../hooks/users/useRemoveUser";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

const UserProfileDetail: React.FC = () => {
  const { data: userData, error, isError, isPending } = useGetUsers();
  const { id } = useParams();
  const { themeColor } = useThemeColor();

  const [isRemoveOpen, setIsRemoveOpen] = useState<boolean>(false);
  //   const [isUpdateOpen, setIsUpdateOpen] = useState<boolean>(false);

  const removeUserMutation = useRemoveUser();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const matchUser = userData?.filter((user) => user?.id === Number(id));

  const handleRemoveUser = (id: number) => {
    console.log("delete user id: ", id);
    removeUserMutation.mutate(id, {
      onSuccess: () => {
        toast.success("کاربر مورد نظر با موفقیت حذف شد");
        queryClient.invalidateQueries({ queryKey: ["users"] });
        navigate("/dashboard");
      },
      onError: (error) => {
        const axiosError = error as AxiosError;
        console.log("An error occured while removing user: ", axiosError);
      },
    });
  };

  if (isPending) return <Dots />;

  if (isError) {
    console.log(`An error occured: ${error}`);
  }

  return (
    <>
      <div className="mx-auto w-full max-w-2xl px-1 pb-10 pt-2">
        {matchUser?.map((user) => (
          <div
            key={user.id}
            className="w-full min-w-0 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8 dark:border-gray-800 dark:bg-gray-950"
          >
            {isRemoveOpen && (
              <CustomModal
                isOpen={isRemoveOpen}
                onClose={() => setIsRemoveOpen(false)}
                title="حذف کاربر"
              >
                <p className="text-gray-800 dark:text-gray-200 text-center text-base font-medium">
                  از حذف کاربر اطمینان دارید؟
                </p>

                <div className="flex flex-row items-center gap-4 mt-8">
                  <button
                    type="button"
                    className="py-2 px-4 rounded-full bg-red-500 text-white hover:opacity-50 transition-opacity flex-1"
                    onClick={() => handleRemoveUser(user?.id)}
                  >
                    بله
                  </button>
                  <button
                    type="button"
                    className="py-2 px-4 rounded-full bg-slate-200 text-gray-800 hover:opacity-50 transition-opacity flex-1"
                    onClick={() => setIsRemoveOpen(false)}
                  >
                    خیر
                  </button>
                </div>
              </CustomModal>
            )}
            <div
              className={`w-24 h-24 flex items-center justify-center rounded-2xl mx-auto border border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-900`}
              id="rotation_profile"
            >
              {user?.image ? (
                <img
                  src={user?.image}
                  alt="User Image"
                  className="rounded-2xl object-cover w-full h-full"
                />
              ) : (
                <FaUser className="text-4xl text-gray-400" />
              )}
            </div>
            <div className="mt-5 text-center flex flex-col gap-3">
              <h3 className="text-gray-800 dark:text-white text-lg font-semibold">
                {user.first_name} {user.last_name}
              </h3>
              <span className="text-base text-gray-500 dark:text-gray-300 font-medium">
                {user.phone_number}
              </span>
              <span className={`mx-auto rounded-lg bg-gray-100 px-3 py-1 text-sm text-${themeColor}-500 font-medium dark:bg-gray-900`}>
                {user.is_owner ? "مدیر" : "کاربر"}
              </span>
              <div className="mt-3 flex flex-row items-center justify-center gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
                <button
                  type="button"
                  aria-label="ویرایش کاربر"
                  className="min-h-11 min-w-11 p-3 rounded-xl bg-gray-100 dark:bg-gray-800 dark:border-none text-gray-600 dark:text-gray-300 shadow-sm border border-gray-200 hover:opacity-50 transition-opacity"
                >
                  <FaPen aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="حذف کاربر"
                  className="min-h-11 min-w-11 p-3 rounded-xl bg-gray-100 dark:bg-gray-800 dark:border-none text-red-500 shadow-sm border border-gray-200 hover:opacity-50 transition-opacity"
                  onClick={() => setIsRemoveOpen(true)}
                >
                  <FaTrash aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

export default UserProfileDetail;
