import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/ui/components/ui/select";

const ALL_OPTION_VALUE = "__all__";
const OPTION_VALUE_PREFIX = "__option__:";

interface FilterSelectProps {
  "aria-label": string;
  allOptionLabel: string;
  options: readonly { value: string; label: string }[];
  value: string | null;
  onValueChange: (value: string | null) => void;
  disabled?: boolean;
}

const encodeOptionValue = (value: string) => `${OPTION_VALUE_PREFIX}${value}`;

const FilterSelect = ({
  "aria-label": ariaLabel,
  allOptionLabel,
  options,
  value,
  onValueChange,
  disabled = false,
}: FilterSelectProps) => (
  <Select
    disabled={disabled}
    value={value === null ? ALL_OPTION_VALUE : encodeOptionValue(value)}
    onValueChange={(nextValue) => {
      if (nextValue === ALL_OPTION_VALUE) {
        onValueChange(null);
        return;
      }

      const option = options.find(
        (candidate) => encodeOptionValue(candidate.value) === nextValue,
      );
      if (option) onValueChange(option.value);
    }}
  >
    <SelectTrigger aria-label={ariaLabel} className="w-fit">
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value={ALL_OPTION_VALUE}>{allOptionLabel}</SelectItem>
      {options.map((option) => (
        <SelectItem key={option.value} value={encodeOptionValue(option.value)}>
          {option.label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

export { FilterSelect };
export type { FilterSelectProps };
