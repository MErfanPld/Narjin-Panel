import { z } from "zod";

export type BusinessData = z.infer<typeof businessSchema>;

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-_]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

const latinDigits = (v: string) => v.replace(/[۰-۹٠-٩]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".includes(d) ? "۰۱۲۳۴۵۶۷۸۹".indexOf(d) : "٠١٢٣٤٥٦٧٨٩".indexOf(d)));
export const businessSchema = z.object({
  name: z.string().trim().max(255).min(3, "نام کسب‌وکار باید حداقل ۳ کاراکتر باشد"),

  slug: z
    .string()
    .min(3, "اسلاگ باید حداقل ۳ کاراکتر باشد")
    .transform(slugify)
    .refine((v) => v.length >= 3 && v.length <= 255, "آدرس اختصاصی باید ۳ تا ۲۵۵ نویسه باشد")
    .refine((v) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v), {
      message: "اسلاگ فقط حروف کوچک انگلیسی، عدد و خط تیره (مثال: my-salon)",
    }),

  business_type: z.enum(["male_salon", "female_salon"], {
    message: "لطفاً نوع کسب‌وکار را انتخاب کنید",
  }),

  address: z.string().trim().max(255).min(10, "آدرس وارد شده خیلی کوتاه است"),

  // موبایل
  phone_number: z
    .string()
    .transform(latinDigits)
    .transform((v) => v.trim().replace(/[\s-]/g, ""))
    .pipe(z.string().regex(/^09\d{9}$/, "شماره موبایل معتبر نیست (مثال: 09123456789)")),

  // تلفن ثابت
  telephone_number: z
    .string()
    .transform(latinDigits)
    .transform((v) => v.trim().replace(/[\s-]/g, ""))
    .pipe(z.string().refine(v => !v || /^\d{8,15}$/.test(v), "تلفن ثابت معتبر نیست (مثال: 021-12345678)")),
});
