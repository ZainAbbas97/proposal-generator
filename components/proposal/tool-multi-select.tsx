'use client';

import { Check, Plus, Wrench, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

const DEFAULT_TOOLS = ['ClickUp', 'Notion', 'Monday', 'Zoho', 'HubSpot', 'n8n', 'Zapier', 'Make'] as const;

type ToolMultiSelectProps = {
  value: string[];
  onChange: (next: string[]) => void;
};

function keyForTool(tool: string): string {
  return tool.toLowerCase().trim().replace(/\s+/g, '-');
}

function toolIcon(tool: string) {
  return <Wrench className="h-3.5 w-3.5" aria-hidden />;
}

export function ToolMultiSelect({ value, onChange }: ToolMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const options = useMemo(() => DEFAULT_TOOLS.map((label) => ({ label, key: keyForTool(label) })), []);
  const existing = useMemo(() => new Set(options.map((o) => o.label.toLowerCase())), [options]);
  const hasSelected = value.length > 0;
  const customCandidate = query.trim();
  const canAddCustom = customCandidate.length > 0 && !existing.has(customCandidate.toLowerCase());

  const toggle = (tool: string): void => {
    if (value.includes(tool)) {
      onChange(value.filter((entry) => entry !== tool));
      return;
    }

    onChange([...value, tool]);
  };

  const addCustom = (): void => {
    const custom = customCandidate;
    if (!custom) return;
    if (!value.includes(custom)) {
      onChange([...value, custom]);
    }
    setQuery('');
  };

  return (
    <div className="space-y-3">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className={cn(
              'h-10 w-full justify-between border-white/12 bg-[#0A0A0A] text-zinc-200 hover:bg-zinc-900',
              hasSelected && 'shadow-violet'
            )}
          >
            {hasSelected ? `${value.length} tool${value.length === 1 ? '' : 's'} selected` : 'Select tools (optional)'}
            <span className="text-xs text-zinc-500">Search</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
          <Command shouldFilter>
            <CommandInput placeholder="Search tools..." value={query} onValueChange={setQuery} />
            <CommandList>
              <CommandEmpty>No matching tools.</CommandEmpty>
              <CommandGroup heading="Tool Stack">
                {options.map((option) => {
                  const selected = value.includes(option.label);
                  return (
                    <CommandItem
                      key={option.key}
                      value={option.label}
                      onSelect={() => toggle(option.label)}
                      className="group"
                      data-tool={option.key}
                    >
                      <div className="mr-2 flex h-5 w-5 items-center justify-center rounded-sm border border-white/10 bg-zinc-900 text-zinc-300">
                        {selected ? <Check className="h-3.5 w-3.5 text-violet-300" /> : toolIcon(option.label)}
                      </div>
                      <span>{option.label}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>

              <CommandSeparator />

              <CommandGroup heading="Custom">
                <CommandItem disabled={!canAddCustom} onSelect={addCustom} value={`custom-${customCandidate}`}>
                  <Plus className="mr-2 h-4 w-4" />
                  {canAddCustom ? `Add custom tool “${customCandidate}”` : 'Type a custom tool name'}
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {hasSelected && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <TooltipProvider>
              {value.map((tool) => {
                const key = keyForTool(tool);
                return (
                  <Badge
                    key={tool}
                    variant="outline"
                    className="tool-chip gap-1.5 border-white/20 bg-zinc-900/80 px-2.5 py-1 text-zinc-200"
                    data-tool={key}
                  >
                    {toolIcon(tool)}
                    <span>{tool}</span>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={() => onChange(value.filter((entry) => entry !== tool))}
                          className="rounded-full text-zinc-400 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]"
                          aria-label={`Remove ${tool}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>Remove</TooltipContent>
                    </Tooltip>
                  </Badge>
                );
              })}
            </TooltipProvider>
          </div>

          <Button type="button" variant="ghost" className="h-8 px-0 text-zinc-400 hover:bg-transparent hover:text-zinc-100" onClick={() => onChange([])}>
            Clear all
          </Button>
        </div>
      )}
    </div>
  );
}
