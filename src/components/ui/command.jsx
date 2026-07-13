import { forwardRef } from "react";
import { Command as CommandPrimitive } from "cmdk";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "@/components/ui/command.module.scss";

export const Command = forwardRef(({ className, ...props }, ref) => (
  <CommandPrimitive
    ref={ref}
    className={cn(styles.root, className)}
    {...props}
  />
));
Command.displayName = "Command";

export const CommandInput = forwardRef(({ className, ...props }, ref) => (
  <div className={styles.inputWrapper}>
    <Search size={16} className={styles.searchIcon} />
    <CommandPrimitive.Input
      ref={ref}
      className={cn(styles.input, className)}
      {...props}
    />
  </div>
));
CommandInput.displayName = "CommandInput";

export const CommandList = forwardRef(({ className, ...props }, ref) => (
  <CommandPrimitive.List
    ref={ref}
    className={cn(styles.list, className)}
    {...props}
  />
));
CommandList.displayName = "CommandList";

export const CommandEmpty = forwardRef((props, ref) => (
  <CommandPrimitive.Empty ref={ref} className={styles.empty} {...props} />
));
CommandEmpty.displayName = "CommandEmpty";

export const CommandGroup = forwardRef(({ className, ...props }, ref) => (
  <CommandPrimitive.Group
    ref={ref}
    className={cn(styles.group, className)}
    {...props}
  />
));
CommandGroup.displayName = "CommandGroup";

export const CommandItem = forwardRef(({ className, ...props }, ref) => (
  <CommandPrimitive.Item
    ref={ref}
    className={cn(styles.item, className)}
    {...props}
  />
));
CommandItem.displayName = "CommandItem";
