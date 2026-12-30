import type { SelectOption } from "@/ui/components/atoms/BaseSelect";
import { FilterSelect } from "@/ui/components/atoms/FilterSelect";

interface DataTableFilter {
  param: string;
  label: string;
  options: readonly SelectOption[];
}

interface DataTableFilterGroupProps {
  filters: readonly DataTableFilter[];
  values: Readonly<Record<string, string | null>>;
  onFilterChange: (param: string, value: string | null) => void;
}

const DataTableFilterGroup = ({
  filters,
  values,
  onFilterChange,
}: DataTableFilterGroupProps) => {
  if (filters.length === 0) return null;

  return (
    <div className="flex flex-wrap items-end gap-2">
      {filters.map(({ param, label, options }) => {
        const selectedValue =
          options.find((option) => option.value === values[param])?.value ??
          null;
        return (
          <FilterSelect
            key={param}
            aria-label={label}
            allOptionLabel="전체"
            options={options}
            value={selectedValue}
            disabled={options.length === 0}
            onValueChange={(nextValue) => {
              if (nextValue !== selectedValue) onFilterChange(param, nextValue);
            }}
          />
        );
      })}
    </div>
  );
};

export { DataTableFilterGroup };
export type { DataTableFilter, DataTableFilterGroupProps };
