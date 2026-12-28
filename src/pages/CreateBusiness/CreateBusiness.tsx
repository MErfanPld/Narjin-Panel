import Button from "../../components/Button/Button";
import { Link, useNavigate } from "react-router";
import {
  FaStore,
  FaLink,
  FaTag,
  FaMapMarkerAlt,
  FaPhone,
  FaPhoneAlt,
} from "react-icons/fa";
import { useForm, useController } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect, useRef } from "react";
import { BusinessData, businessSchema } from "../../schemas/business.schema";
import { useAddBusiness } from "../../hooks/business/useAddBusiness";
import toast from "react-hot-toast";
import { useUserType } from "../../context/UserTypeContext";
import { useQueryClient } from "@tanstack/react-query";
import { parseApiError } from "../../utils/parseApiError";
import { toSlug, toSlugLive } from "../../utils/slug";

const CreateBusiness: React.FC = () => {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    control,
    formState: { errors },
  } = useForm<BusinessData>({
    resolver: zodResolver(businessSchema),
    defaultValues: {
      name: "",
      slug: "",
      business_type: undefined,
      address: "",
      phone_number: "",
      telephone_number: "",
    },
  });

  const navigate = useNavigate();
  const addBusinessMutation = useAddBusiness();
  const { setUserType } = useUserType();
  const queryClient = useQueryClient();

  const nameValue = watch("name");
  const slugValue = watch("slug");

  // Track whether the user has manually edited the slug.
  // While false, slug auto-syncs from the business name.
  const slugEditedRef = useRef(false);

  // Slug is fully controlled by RHF via useController.
  const { field: slugField } = useController({
    name: "slug",
    control,
    defaultValue: "",
  });

  // Auto-derive slug from name while the user hasn't touched the slug field.
  useEffect(() => {
    if (slugEditedRef.current) return;
    const derived = toSlug(nameValue || "");
    if (derived !== slugValue) {
      setValue("slug", derived, { shouldValidate: !!derived });
    }
  }, [nameValue, slugValue, setValue]);

  const handleBack = () => navigate(-1);

  const onSubmit = (data: BusinessData) => {
    if (addBusinessMutation.isPending) return;
    addBusinessMutation.mutate(
      {
        ...data,
        slug: toSlug(data.slug),
      },
      {
        onSuccess: (business) => {
          setUserType("owner");
          queryClient.invalidateQueries({ queryKey: ["subscription-status"] });
          queryClient.setQueryData(["business-me"], business);
          queryClient.invalidateQueries({ queryKey: ["business-me"] });

          if (business?.is_active) {
            toast.success("کسب‌وکار فعال شد. ۱۴ روز دوره آزمایشی شروع شد.");
            navigate("/dashboard");
          } else {
            toast.success("درخواست ثبت شد. در انتظار تأیید...");
            navigate("/waiting-room");
          }
        },
        onError: (error: unknown) => {
          console.error(error);
          toast.error(parseApiError(error));
        },
      },
    );
  };

  return (
    <div className="bg-gray-50 dark:bg-gray-900 flex flex-col items-center justify-center p-4 min-h-full">
      <div className="bg-white dark:bg-gray-800 rounded-full p-2 flex justify-center items-center my-6">
        <img
          src="/images/logo-main.png"
          alt="Logo"
          className="w-40 h-40 object-contain rounded-full shadow-xl border border-primary-green-500"
        />
      </div>

      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-gray-800 shadow-lg border border-gray-100 dark:border-gray-700">
        <div className="border-b border-gray-100 dark:border-gray-700 p-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white text-center">
            ثبت کسب‌وکار
          </h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-300 text-center">
            لطفاً اطلاعات کسب‌وکار خود را وارد کنید.
          </p>
        </div>

        <div className="px-6 pt-3 text-center"><Link to="/help" state={{from:"/create-business"}} className="text-sm font-bold text-emerald-700 underline dark:text-emerald-300">آموزش ثبت و راه‌اندازی سالن</Link></div>
        <form className="space-y-6 p-6" onSubmit={handleSubmit(onSubmit)}>
          {/* Name */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
              نام کسب‌وکار
            </label>
            <div className="relative">
              <FaStore className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="مثلاً سالن زیبایی نیلوفر"
                className={`primary-input-green pr-10 ${errors.name ? "outline-red-500" : ""}`}
                {...register("name")}
              />
            </div>
            {errors.name && (
              <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>
            )}
          </div>

          {/* Slug — controlled via useController, space→dash live, trim on blur */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
              آدرس اختصاصی (Slug)
            </label>
            <div className="relative">
              <FaLink className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="niloufar-beauty"
                dir="ltr"
                className={`primary-input-green pl-10 text-left ${errors.slug ? "outline-red-500" : ""}`}
                name={slugField.name}
                ref={slugField.ref}
                value={slugField.value ?? ""}
                onChange={(e) => {
                  const next = toSlugLive(e.target.value);
                  // اگر کاربر فیلد را کاملاً خالی کرد، تولید خودکار از نام دوباره فعال می‌شود
                  slugEditedRef.current = next !== "";
                  slugField.onChange(next);
                }}
                onBlur={(e) => {
                  // Final trim of any trailing dash on blur.
                  slugField.onChange(toSlug(e.target.value));
                  slugField.onBlur();
                }}
              />
            </div>
            {errors.slug && (
              <p className="mt-1 text-sm text-red-600">{errors.slug.message}</p>
            )}

            {slugValue ? (
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                آدرس نهایی:{" "}
                <span className="font-mono" dir="ltr">
                  panel.narjin.ir
                </span>
              </p>
            ) : (
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                آدرس از روی نام کسب‌وکار به‌صورت انگلیسی ساخته می‌شود و می‌توانید
                آن را ویرایش کنید. فقط حروف انگلیسی، اعداد و{" "}
                <span className="font-mono">-</span> مجاز است. مثال:{" "}
                <span className="font-mono" dir="ltr">
                  my-beauty-salon
                </span>
              </p>
            )}
          </div>

          {/* Type — only male / female salon */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
              نوع کسب‌وکار
            </label>
            <div className="relative">
              <FaTag className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <select
                className={`primary-input-green pr-10 dark:bg-gray-700 dark:text-gray-100 ${
                  errors.business_type ? "outline-red-500" : ""
                }`}
                {...register("business_type")}
              >
                <option value="">انتخاب کنید</option>
                <option value="male_salon">آرایشگاه مردانه</option>
                <option value="female_salon">آرایشگاه زنانه</option>
              </select>
            </div>
            {errors.business_type && (
              <p className="mt-1 text-sm text-red-600">
                {errors.business_type.message}
              </p>
            )}
          </div>

          {/* Address */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
              آدرس
            </label>
            <div className="relative">
              <FaMapMarkerAlt className="absolute right-3 top-3 text-gray-400" />
              <textarea
                rows={3}
                placeholder="آدرس کامل کسب‌وکار را وارد کنید..."
                className={`primary-input-green pr-10 h-auto min-h-20 ${
                  errors.address ? "outline-red-500" : ""
                }`}
                {...register("address")}
              />
            </div>
            {errors.address && (
              <p className="mt-1 text-sm text-red-600">
                {errors.address.message}
              </p>
            )}
          </div>

          {/* Mobile */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
              شماره موبایل
            </label>
            <div className="relative">
              <FaPhone className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="tel"
                placeholder="09123456789"
                className={`primary-input-green pr-10 ${
                  errors.phone_number ? "outline-red-500" : ""
                }`}
                {...register("phone_number")}
              />
            </div>
            {errors.phone_number && (
              <p className="mt-1 text-sm text-red-600">
                {errors.phone_number.message}
              </p>
            )}
          </div>

          {/* Landline */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-200">
              تلفن ثابت (اختیاری)
            </label>
            <div className="relative">
              <FaPhoneAlt className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="tel"
                placeholder="021-12345678"
                className={`primary-input-green pr-10 ${
                  errors.telephone_number ? "outline-red-500" : ""
                }`}
                {...register("telephone_number")}
              />
            </div>
            {errors.telephone_number && (
              <p className="mt-1 text-sm text-red-600">
                {errors.telephone_number.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="delete"
              onClick={handleBack}
              disabled={addBusinessMutation.isPending}
            >
              انصراف
            </Button>
            <Button type="submit" variant="green" disabled={addBusinessMutation.isPending}>
              {addBusinessMutation.isPending ? "در حال ثبت..." : "ثبت کسب‌وکار"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateBusiness;
