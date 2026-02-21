
"use client";

import { useState } from "react";
import { PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CreateCompetitionForm } from "./CreateCompetitionForm";

export function CreateCompetitionDialog() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Create Competition
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Create a New Competition</DialogTitle>
          <DialogDescription>
            Fill out the details below to launch a new trading competition. It will be visible to all users.
          </DialogDescription>
        </DialogHeader>
        <CreateCompetitionForm onFinished={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
