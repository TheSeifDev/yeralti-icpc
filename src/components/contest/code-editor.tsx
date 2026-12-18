"use client";

import dynamic from "next/dynamic";
import { cpp } from "@codemirror/lang-cpp";
import { python } from "@codemirror/lang-python";
import { Skeleton } from "@/components/ui/skeleton";
import type { Language } from "@/shared/schemas";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), {
  ssr: false,
  loading: () => <Skeleton className="h-80 w-full rounded-lg" />,
});

export function CodeEditor({
  value,
  language,
  onChange,
}: {
  value: string;
  language: Language;
  onChange: (value: string) => void;
}) {
  return (
    <div
      className="overflow-hidden rounded-lg border border-border bg-white text-ink"
      dir="ltr"
    >
      <CodeMirror
        value={value}
        height="320px"
        extensions={[language === "cpp" ? cpp() : python()]}
        onChange={onChange}
        basicSetup={{
          lineNumbers: true,
          highlightActiveLine: true,
          autocompletion: true,
          foldGutter: true,
        }}
      />
    </div>
  );
}
