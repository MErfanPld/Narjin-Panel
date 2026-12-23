import {isAxiosError} from "axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../../context/AuthContext";
import { registerFn } from "../../../services/accounts/register/registerFn";
import { storeAuthTokens } from "../../../utils/tokenHelper";
import { useNavigate } from "react-router";
import toast from "react-hot-toast";
import { useUserType } from "../../../context/UserTypeContext";
import { useJoinedBusiness } from "../../../context/JoinedBusinessContext";
import { parseApiError } from "../../../utils/parseApiError";
import { forgetRegistrationChallenge } from "../../../utils/registrationSession";

export const useRegister = () => {
  const queryClient = useQueryClient();
  const { login: loginContext } = useAuth();
  const navigate = useNavigate();
  const { clearUserType } = useUserType();
  const { clearJoinedBusiness } = useJoinedBusiness();

  return useMutation({
    mutationFn: registerFn,
    gcTime: 0, // Registration includes a password: discard inactive mutation data promptly.
    onSuccess: (data) => {
      forgetRegistrationChallenge();
      // New account → wipe previous role / salon from this browser
      clearUserType();
      clearJoinedBusiness();
      localStorage.removeItem("userType");
      localStorage.removeItem("joinedBusiness");

      queryClient.clear();
      storeAuthTokens(data);
      queryClient.setQueryData(["userProfile"], data.user);
      loginContext({ access: data.access, refresh: data.refresh }, data.user);

      toast.success("ثبت‌نام با موفقیت انجام شد!");
      navigate("/role-authentication", { replace: true });
    },
    onError: (error: unknown) => {
      if (isAxiosError(error) && error.response?.data?.code === "otp_required") {
        toast.success("کد پیامک‌شده را وارد کنید");
        return;
      }
      toast.error(parseApiError(error));
    },
  });
};
