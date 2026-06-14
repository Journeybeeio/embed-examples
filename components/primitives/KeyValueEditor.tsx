import { Button } from "@/components/primitives/Button";
import { TextInput } from "@/components/primitives/TextInput";

export const KeyValueEditor = ({
  rows,
  onChange,
  keyPlaceholder = "key",
  valuePlaceholder = "value",
}: {
  rows: { key: string; value: string }[];
  onChange: (rows: { key: string; value: string }[]) => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
}) => {
  const update = (i: number, patch: Partial<{ key: string; value: string }>) =>
    onChange(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const remove = (i: number) => onChange(rows.filter((_, idx) => idx !== i));

  const add = () => onChange([...rows, { key: "", value: "" }]);

  return (
    <div className="space-y-2">
      {rows.map((row, i) => (
        <div key={i} className="flex items-center gap-2">
          <TextInput
            value={row.key}
            placeholder={keyPlaceholder}
            onChange={(e) => update(i, { key: e.target.value })}
            className="font-mono"
          />
          <TextInput
            value={row.value}
            placeholder={valuePlaceholder}
            onChange={(e) => update(i, { value: e.target.value })}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => remove(i)}
            aria-label="Remove row"
            className="shrink-0 px-2 text-zinc-400 hover:text-rose-600"
          >
            ✕
          </Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={add}>
        + Add field
      </Button>
    </div>
  );
};
