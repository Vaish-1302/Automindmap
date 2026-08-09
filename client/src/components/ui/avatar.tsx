"use client"     //Framework that this file should run on the client side.

import * as React from "react"
import * as AvatarPrimitive from "@radix-ui/react-avatar" //code is not creating the avatar functionality completely from scratch. It uses the Radix UI Avatar component underneath.

import { cn } from "@/lib/utils" //'cn' usually means class names. It's a utility function that combines CSS class names.

const Avatar = React.forwardRef< //forwardRef allows the component to forward a reference to the underlying element.
  React.ElementRef<typeof AvatarPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root>
>(({ className, ...props }, ref) => (         // Suppose someone uses:
  //     <Avatar className="border-2" />
  //     Then:
  //       className
  //     Contains:
  //       border-2
  //     And:
  //       ...props - collects the other properties passed to the component.

  <AvatarPrimitive.Root
    ref={ref}     //This creates the root container for the avatar using Radix.
    className={cn(
      "relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full", // Styling the avatar container
      className
    )}
    {...props}    //This passes all the remaining properties to the Radix component. This is called prop spreading.
  />
))
Avatar.displayName = AvatarPrimitive.Root.displayName

const AvatarImage = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Image>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Image
    ref={ref}
    className={cn("aspect-square h-full w-full", className)}
    {...props}
  />
))
AvatarImage.displayName = AvatarPrimitive.Image.displayName

const AvatarFallback = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Fallback>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Fallback
    ref={ref}
    className={cn(
      "flex h-full w-full items-center justify-center rounded-full bg-muted",
      className
    )}
    {...props}
  />
))
AvatarFallback.displayName = AvatarPrimitive.Fallback.displayName

export { Avatar, AvatarImage, AvatarFallback }
