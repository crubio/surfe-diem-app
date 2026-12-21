import { NoData } from "@features/cards/no_data";
import { Card, CardContent, Skeleton, Typography } from "@mui/material";


type ValueCardSmallProps = {
  title: string;
  value: string | number;
  isLoading: boolean;
}

const ValueCardSmall = (props: ValueCardSmallProps) => {
  return (
    <>
      <Card sx={{ height: '100%', textAlign: 'center' }}>
        <CardContent sx={{ py: 2 }}>
          {props.isLoading ? (
            // 2.25rem value (line-height 1.6) + caption line
            <>
              <Skeleton variant="rounded" width="50%" height={36} sx={{ mx: 'auto', my: '11px' }} />
              <Skeleton variant="rounded" width="35%" height={14} sx={{ mx: 'auto', my: '3px' }} />
            </>
          ) : props.value ? (
            <>
              <Typography variant="h6" component="div" color="primary.main" sx={{ fontWeight: 'bold', fontSize: '2.25rem' }}>
                {props.value}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {props.title}
              </Typography>
            </>
          ) : (
            <NoData />
          )}
        </CardContent>
      </Card>
    </>
  )
}

export default ValueCardSmall;