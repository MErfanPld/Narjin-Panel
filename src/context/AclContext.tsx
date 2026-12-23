// src/context/AclContext.tsx
import React, { createContext, ReactNode, useContext, useMemo } from "react";
import { useGetProfile } from "../hooks/profile/useGetProfile";
import { useGetMyPermissions } from "../hooks/permissions/useGetMyPermissions";
import { useBusinessMe } from "../hooks/business/useBusinessMe";
import { useUserType } from "./UserTypeContext";
import { useFeatures } from "../hooks/subscription/useFeature";
import {
  PermissionsList,
  type UserPermissionResponse,
} from "../types/permissions";

interface AclContextType {
  userPermissions: string[];
  hasPermission: (permission: string | PermissionsList) => boolean;
  role: "admin" | "employee" | "normal-user";
  isOwner: boolean;
  isSuperuser: boolean;
  isLoading: boolean;
  isBusinessOwner: boolean;
}

export interface AclProviderProps {
  children: ReactNode;
}

const AclContext = createContext<AclContextType | undefined>(undefined);

const extractPermissionCodes = (
  data: UserPermissionResponse | null | undefined,
): string[] => {
  if (!data) return [];

  if (
    Array.isArray(data.permissions_display) &&
    data.permissions_display.length > 0
  ) {
    return data.permissions_display
      .map((p) => p.code)
      .filter((code): code is string => Boolean(code));
  }

  return [];
};

export const AclProvider: React.FC<AclProviderProps> = ({ children }) => {
  const { data: userInfo, isLoading: profileLoading } = useGetProfile();
  const { userType } = useUserType();

  const isOwnerFlag = !!userInfo?.is_owner;
  const isSuperuser = !!userInfo?.is_superuser;

  const shouldCheckBusiness =
    isOwnerFlag || userType === "owner" || userType === null;

  const {
    data: businessMe,
    isLoading: businessLoading,
    isSuccess: hasBusiness,
  } = useBusinessMe(shouldCheckBusiness);

  const isBusinessOwner =
    isOwnerFlag || (hasBusiness && businessMe?.is_active !== false);

  // اشتراک سالن (فیچرها/مجوزهای مؤثر) برای مالک و «کارمند» از یک endpoint می‌آید؛
  // برای کارمند، permissions سمت سرور = مجوزهای نقش ∩ ویژگی‌های اشتراک سالن.
  const roleResolved = !profileLoading && !(shouldCheckBusiness && businessLoading);
  const {
    permissions: subscriptionPermissions,
    isInitialLoading: featuresLoading,
    panelOk,
    role: accessRole,
  } = useFeatures(!isSuperuser && roleResolved);
  const isEmployeeByAccess = accessRole === "employee";

  // ACL کلاسیک (مجوزهای خودِ کاربر) فقط برای کاربرانی که از اشتراک سالن دسترسی نمی‌گیرند
  // (مثلاً مشتری با نقش)؛ مالک، سوپریوزر و کارمند سالن درخواست اضافه نمی‌زنند.
  const needsClassicAcl =
    roleResolved && !featuresLoading && !isBusinessOwner && !isSuperuser && !isEmployeeByAccess;
  const { data: userPermissionData, isLoading: permissionsLoading } =
    useGetMyPermissions(needsClassicAcl);
  const userPermissions = useMemo<string[]>(() => {
    if (isSuperuser) return Object.values(PermissionsList);

    if (isBusinessOwner || isEmployeeByAccess) {
      return subscriptionPermissions;
    }

    return extractPermissionCodes(userPermissionData);
  }, [
    isSuperuser,
    isBusinessOwner,
    isEmployeeByAccess,
    subscriptionPermissions,
    userPermissionData,
  ]);

  const role = useMemo<"admin" | "employee" | "normal-user">(() => {
    if (isSuperuser || isBusinessOwner) return "admin";
    if (isEmployeeByAccess || userInfo?.application_role === "employee" || userPermissions.length > 0) return "employee";
    return "normal-user";
  }, [isSuperuser, isBusinessOwner, isEmployeeByAccess, userInfo?.application_role, userPermissions.length]);

  const hasPermission = (permission: string | PermissionsList): boolean => {
    if (isSuperuser) return true;

    if (isBusinessOwner || isEmployeeByAccess) {
      if (!panelOk) return false;
      return userPermissions.includes(permission);
    }

    return userPermissions.includes(permission);
  };

  const isLoading =
    profileLoading ||
    (shouldCheckBusiness && businessLoading) ||
    (!isSuperuser && roleResolved && featuresLoading) ||
    (needsClassicAcl && permissionsLoading);

  const value: AclContextType = {
    userPermissions,
    hasPermission,
    role,
    isOwner: isOwnerFlag || hasBusiness,
    isSuperuser,
    isLoading,
    isBusinessOwner,
  };

  return <AclContext.Provider value={value}>{children}</AclContext.Provider>;
};

export const useAcl = () => {
  const context = useContext(AclContext);
  if (!context) {
    throw new Error("useAcl must be used within AclProvider");
  }
  return context;
};

export const useAclOptional = () => useContext(AclContext);
