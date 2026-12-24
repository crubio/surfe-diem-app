import NorthIcon from '@mui/icons-material/North';

interface DirectionArrowProps {
  /** Degrees the swell comes from; the arrow points the way it travels */
  deg: number;
  lowConfidence: boolean;
}

export const DirectionArrow = ({ deg, lowConfidence }: DirectionArrowProps) => (
  <NorthIcon
    sx={{
      fontSize: '1.125rem',
      transform: `rotate(${(deg + 180) % 360}deg)`,
      opacity: lowConfidence ? 0.4 : 0.85,
      verticalAlign: 'middle',
      mr: 0.25,
    }}
  />
);
