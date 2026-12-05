import { Suspense } from "react";
import { MfaForm } from "./mfa-form";

export default function MfaPage() {
  return (
    <Suspense>
      <MfaForm />
    </Suspense>
  );
}
