import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
const buttonVariants = cva("transition-colors disabled:pointer-events-none", {
  variants: {
    variant: { default: "primary", outline: "google", link: "hover:underline" },
  },
  defaultVariants: { variant: "default" },
});
export function Button({
  variant,
  className,
  ...props
}: ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return (
    <button
      data-slot="button"
      className={buttonVariants({ variant, className })}
      {...props}
    />
  );
}
