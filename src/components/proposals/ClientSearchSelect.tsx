import { useState, useMemo, useRef, useEffect } from "react";
import { Check, ChevronsUpDown, Building2, User, Plus, Search, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useContacts } from "@/hooks/useContacts";
import { useCompanies } from "@/hooks/useCompanies";
import { useLeads } from "@/hooks/useLeads";
import type { ClientType } from "./proposalConstants";

interface ClientOption {
  id: string;
  name: string;
  email?: string | null | undefined;
  phone?: string | null | undefined;
  tax_id?: string | null | undefined;
  address?: string | null | undefined;
}

interface ClientSearchSelectProps {
  clientType: ClientType;
  value: string | null;
  onChange: (value: string | null, client: ClientOption | null) => void;
  placeholder?: string | undefined;
  disabled?: boolean | undefined;
}

export function ClientSearchSelect({
  clientType,
  value,
  onChange,
  placeholder = "Selecionar cliente...",
  disabled = false,
}: ClientSearchSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  const { contacts, isLoading: loadingContacts } = useContacts();
  const { companies, isLoading: loadingCompanies } = useCompanies();

  const { data: leads, isLoading: loadingLeads } = useLeads();

  const isLoading = clientType === "contact" ? loadingContacts : clientType === "lead" ? loadingLeads : loadingCompanies;

  // Map data to common ClientOption format
  const options: ClientOption[] = useMemo(() => {
    if (clientType === "lead") {
      return (leads || []).map((l: any) => ({
        id: l.id,
        name: l.name || l.company_name || "—",
        email: l.email,
        phone: l.phone,
        tax_id: l.nif ?? l.tax_id ?? null,
        address: l.address ?? null,
      }));
    }
    if (clientType === "contact") {
      return (contacts || []).map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        tax_id: c.tax_id,
        address: null, // Contacts may not have address field
      }));
    } else {
      return (companies || []).map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        tax_id: c.tax_id,
        address: c.address,
      }));
    }
  }, [clientType, contacts, companies, leads]);

  // Filter options based on search
  const filteredOptions = useMemo(() => {
    if (!search.trim()) return options;
    const norm = (v?: string | null) =>
      (v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const terms = norm(search).split(/\s+/).filter(Boolean);
    return options.filter((opt) => {
      const hay = [opt.name, opt.email, opt.phone, opt.tax_id].map(norm).join(" ");
      return terms.every((t) => hay.includes(t));
    });
  }, [options, search]);

  const selectedClient = options.find((opt) => opt.id === value);

  const handleSelect = (clientId: string) => {
    const client = options.find((opt) => opt.id === clientId);
    onChange(clientId, client || null);
    setOpen(false);
    setSearch("");
  };

  const handleClear = () => {
    onChange(null, null);
    setOpen(false);
    setSearch("");
  };

  const Icon = clientType === "company" ? Building2 : clientType === "lead" ? Sparkles : User;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
          disabled={disabled}
        >
          <div className="flex items-center gap-2 truncate">
            <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
            {selectedClient ? (
              <span className="truncate">{selectedClient.name}</span>
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
          </div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[400px] p-0" align="start" onOpenAutoFocus={(e) => e.preventDefault()}>
        <Command shouldFilter={false}>
          <CommandInput
            ref={inputRef}
            placeholder={`Pesquisar ${clientType === "contact" ? "contacto" : clientType === "lead" ? "lead" : "empresa"} (nome, email, telefone, NIF)...`}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            {isLoading ? (
              <div className="py-6 text-center">
                <Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" />
                <p className="text-sm text-muted-foreground mt-2">A carregar...</p>
              </div>
            ) : filteredOptions.length === 0 ? (
              <CommandEmpty>
                <div className="text-center py-4">
                  <Search className="h-8 w-8 mx-auto text-muted-foreground/50 mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Nenhum resultado encontrado
                  </p>
                </div>
              </CommandEmpty>
            ) : (
              <CommandGroup>
                {value && (
                  <CommandItem
                    value="__clear__"
                    onSelect={handleClear}
                    className="text-muted-foreground"
                  >
                    <span>Limpar seleção</span>
                  </CommandItem>
                )}
                {filteredOptions.map((option) => (
                  <CommandItem
                    key={option.id}
                    value={option.id}
                    onSelect={handleSelect}
                    className="flex items-center gap-3"
                  >
                    <Check
                      className={cn(
                        "h-4 w-4",
                        value === option.id ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
                        <span className="font-medium truncate">{option.name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {option.email && <span className="truncate">{option.email}</span>}
                        {option.tax_id && (
                          <>
                            <span>•</span>
                            <span>NIF: {option.tax_id}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
