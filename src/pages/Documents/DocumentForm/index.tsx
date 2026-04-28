import { useParams } from "react-router-dom";
import DocumentFormInner from "./DocumentFormInner";

export default function DocumentFormPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === "new";
  return <DocumentFormInner editId={isNew ? undefined : id} />;
}
