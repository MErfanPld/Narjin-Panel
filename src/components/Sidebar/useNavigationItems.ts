import { useAcl } from "../../context/AclContext";
import { useFeatures } from "../../hooks/subscription/useFeature";
import { resolveMenuItems, type MenuRole } from "./navigationModel";
export function useNavigationItems() {
  const { role, isBusinessOwner, isLoading }=useAcl();
  const {panelOk,hasFeature,isLocked,isInitialLoading}=useFeatures();
  const isOwner=isBusinessOwner || role==="admin";
  const loading=isLoading || (isOwner && isInitialLoading);
  const menuRole: MenuRole | null = loading ? null : isOwner ? "owner" : role==="employee" ? "employee" : "customer";
  return {role:menuRole,loading,items:resolveMenuItems(menuRole,panelOk,hasFeature,isLocked)};
}
