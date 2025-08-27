import Button from "@mui/material/Button";
import { ReactNode } from "react";

interface Props {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}

export default function MiniButton({ children, onClick, disabled }: Props) {
  return (
    <Button
      size="small"
      variant="contained"
      color="error"
      onClick={onClick}
      disabled={disabled}
      sx={{
        minWidth: 60,
        padding: "2px 6px",
        fontSize: "0.6rem",
        lineHeight: 0.9,
        fontWeight: "bold",
      }}
    >
      {children}
    </Button>
  );
}
