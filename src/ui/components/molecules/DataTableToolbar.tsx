import {
  FilterSelect,
  type FilterSelectOption,
} from "@/ui/components/atoms/FilterSelect";

interface DataTableToolbarProps<V extends string> {
  filterLabel: string;
  options: readonly FilterSelectOption<V>[];
  value: string | null;
  onValueChange: (value: V | null) => void;
}

const DataTableToolbar = <V extends string>({
  filterLabel,
  options,
  value,
  onValueChange,
}: DataTableToolbarProps<V>) => {
  const selectedValue =
    options.find((option) => option.value === value)?.value ?? null;

  return (
    <FilterSelect
      ariaLabel={filterLabel}
      allOptionLabel="전체"
      options={options}
      value={selectedValue}
      disabled={options.length === 0}
      onValueChange={(nextValue) => {
        if (nextValue !== selectedValue) onValueChange(nextValue);
      }}
    />
  );
};

export { DataTableToolbar };
export type { DataTableToolbarProps };
