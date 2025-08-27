import Button from "@mui/material/Button";
import { ReactNode } from "react";

interface Props {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  color?: "primary" | "error" | "success";
}

export default function MiniButton({ children, onClick, disabled, color = "primary" }: Props) {
  return (
    <Button
      size="small"
      variant="contained"
      onClick={onClick}
      disabled={disabled}
      color={color}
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
