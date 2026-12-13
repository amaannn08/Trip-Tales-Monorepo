import { requireUser } from "@/features/auth";
import { Editor } from "@/features/posts/editor";
export default async function Page() {
  await requireUser("/posts/new");
  return <Editor />;
}
