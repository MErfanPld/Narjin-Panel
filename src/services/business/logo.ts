import {getBusinessMe, updateBusinessLogo as upload} from "./businessMe";
export const updateBusinessLogo = async (file: File) => upload((await getBusinessMe()).id, file);
