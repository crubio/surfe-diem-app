import { Box, Skeleton, Typography } from "@mui/material";
import { EnhancedSelect } from "components";

// Reusable SearchCard component
type SearchCardProps = {
  label: string;
  items: any[];
  selectValueKey: string;
  doOnSelect: (value: string) => void;
  type: 'spot' | 'buoy';
  placeholder?: string;
  /** Shows a select-sized placeholder until the item list arrives, so the card doesn't grow */
  isLoading?: boolean;
};

const SearchCard = ({
  label,
  items,
  selectValueKey,
  doOnSelect,
  type,
  placeholder,
  isLoading = false
}: SearchCardProps) => (
  <Box>
    <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
      {label}
    </Typography>
    {isLoading && <Skeleton aria-hidden="true" variant="rounded" width="100%" height={56} />}
    {items && items.length > 0 && (
      <EnhancedSelect
        label={label}
        items={items}
        selectValueKey={selectValueKey}
        doOnSelect={doOnSelect}
        type={type}
        placeholder={placeholder}
      />
    )}
  </Box>
);

export default SearchCard;