export interface ExtensionObjectDef {
  type: string;
  label: string;
  labelPt: string;
  icon: string;
  source_table: string;
  color: string;
  description: string;
}

export interface ExtensionFieldDef {
  object_type: string;
  key: string;
  type: "text" | "number" | "date" | "select" | "currency";
  label: string;
}

export interface ExtensionViewDef {
  object_type: string;
  name: string;
  filter: Record<string, unknown>;
}

export interface ExtensionAutomationDef {
  template_key: string;
  label: string;
  description: string;
  trigger: string;
}

export interface ExtensionIntelligenceDef {
  capability: string;
  label: string;
  description: string;
}

export interface ExtensionSettingsPageDef {
  key: string;
  label: string;
  route: string;
}

export interface ExtensionManifest {
  objects?: ExtensionObjectDef[] | undefined;
  fields?: ExtensionFieldDef[] | undefined;
  views?: ExtensionViewDef[] | undefined;
  automations?: ExtensionAutomationDef[] | undefined;
  intelligence?: ExtensionIntelligenceDef[] | undefined;
  settings_pages?: ExtensionSettingsPageDef[] | undefined;
  feature_flags?: string[] | undefined;
}

export interface ModuleWithManifest {
  slug: string;
  name: string;
  manifest: ExtensionManifest;
}
