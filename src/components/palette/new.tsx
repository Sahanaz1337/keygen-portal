import { CommandGroup } from "@/components/ui/command"

import type { Command } from "@/types/palette"

import CommandRow from "./command-row"

export interface NewProps {
  commands: Command[]
  selectedValue: string
  onSelect: (command: Command) => void
}

export default function New({ commands, selectedValue, onSelect }: NewProps) {
  return (
    <>
      <CommandGroup heading="新建">
        {commands.map((command) => (
          <CommandRow
            key={command.id}
            command={command}
            selectedValue={selectedValue}
            onSelect={() => onSelect(command)}
          />
        ))}
      </CommandGroup>
    </>
  )
}
