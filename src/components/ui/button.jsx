import { forwardRef } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 active:scale-[0.97]",
  {
    variants: {
      variant: {
        default:
          "bg-(--color-accent) text-white shadow-sm hover:brightness-110",
        secondary:
          "bg-black/5 dark:bg-white/10 text-(--color-ink) dark:text-(--color-ink-dark) hover:bg-black/8 dark:hover:bg-white/15",
        outline:
          "border border-black/10 dark:border-white/15 bg-transparent hover:bg-black/5 dark:hover:bg-white/10",
        ghost: "hover:bg-black/5 dark:hover:bg-white/10",
        destructive: "bg-(--color-danger) text-white hover:brightness-110",
        link: "text-(--color-accent) underline-offset-4 hover:underline",
        glass: "glass text-(--color-ink) dark:text-(--color-ink-dark) shadow-(--shadow-soft) hover:brightness-105",
      },
      size: {
        default: "h-10 px-5",
        sm: "h-8 px-4 text-[13px]",
        lg: "h-12 px-7 text-base",
        icon: "h-10 w-10",
        "icon-sm": "h-8 w-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export const Button = forwardRef(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
