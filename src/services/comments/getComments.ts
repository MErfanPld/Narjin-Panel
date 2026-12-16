import { Comment } from "../../types/comments";
import { getAllPages } from "../../utils/pagination";

export const getComments = async (): Promise<Comment[]> => {
  try {
    return await getAllPages<Comment>("/comments/");
  } catch (error) {
    console.log(error);
    throw error;
  }
};
