"use client";

import { useState, useRef, useEffect, startTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Save, Loader2, Plus, Trash2, GripVertical, ImageIcon, X, Upload, ChevronDown, ChevronRight, Search, Menu,
} from "lucide-react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import { ImageUpload, type ImageUploadHandle } from "@/components/admin/trek-sections/ImageUpload";
import { updateNavigationSettings } from "./actions";

interface NavItem {
  label: string;
  href: string;
}

interface TrekItem {
  id: string;
  title: string;
  slug: string;
  categoryId: string | null;
  status: string;
  duration: number;
  price: number;
}

interface CategoryWithTreks {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  treks: TrekItem[];
}

const defaultNavItems = [
  { label: "Treks", href: "/treks" },
  { label: "Blog", href: "/blog" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function NavigationForm({
  logo,
  navigation,
  categoryDropdownTreks,
  treksByCategory,
  topBarContent: initialTopBarContent,
}: {
  logo: string;
  navigation: NavItem[];
  categoryDropdownTreks: Record<string, string[]>;
  treksByCategory: CategoryWithTreks[];
  topBarContent?: string;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [logoPublicId, setLogoPublicId] = useState(logo);
  const logoUploadRef = useRef<ImageUploadHandle>(null);
  const [navItems, setNavItems] = useState<NavItem[]>(
    navigation.length > 0 ? navigation : defaultNavItems
  );
  const [categorySearch, setCategorySearch] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  // Top bar content state — lifted from TopBarEditor so we can explicitly
  // pass it through FormData, avoiding reliance on the hidden input's DOM value.
  const [topBarContent, setTopBarContent] = useState(initialTopBarContent || "");

  // Initialize selected treks per category
  const [selectedTreks, setSelectedTreks] = useState<Record<string, string[]>>(() => {
    const initial: Record<string, string[]> = {};
    for (const cat of treksByCategory) {
      initial[cat.slug] = categoryDropdownTreks[cat.slug] || [];
    }
    return initial;
  });

  function addNavItem() {
    setNavItems([...navItems, { label: "", href: "" }]);
  }

  function removeNavItem(index: number) {
    setNavItems(navItems.filter((_, i) => i !== index));
  }

  function updateNavItem(index: number, field: "label" | "href", value: string) {
    const updated = [...navItems];
    updated[index] = { ...updated[index], [field]: value };
    setNavItems(updated);
  }

  function toggleTrekSelection(categorySlug: string, trekId: string) {
    setSelectedTreks((prev) => {
      const current = prev[categorySlug] || [];
      const isSelected = current.includes(trekId);
      return {
        ...prev,
        [categorySlug]: isSelected
          ? current.filter((id) => id !== trekId)
          : [...current, trekId],
      };
    });
  }

  function toggleCategory(categorySlug: string) {
    setExpandedCategories((prev) => ({
      ...prev,
      [categorySlug]: !prev[categorySlug],
    }));
  }

  function toggleAllTreks(categorySlug: string) {
    const cat = treksByCategory.find((c) => c.slug === categorySlug);
    if (!cat) return;
    const currentSelected = selectedTreks[categorySlug] || [];
    if (currentSelected.length === cat.treks.length) {
      setSelectedTreks((prev) => ({ ...prev, [categorySlug]: [] }));
    } else {
      setSelectedTreks((prev) => ({
        ...prev,
        [categorySlug]: cat.treks.map((t) => t.id),
      }));
    }
  }

  /** Swaps two treks' places in the category's dropdown order. */
  function swapDropdownTreks(categorySlug: string, trekId: string, otherTrekId: string) {
    setSelectedTreks((prev) => {
      const ids = [...(prev[categorySlug] || [])];
      const i = ids.indexOf(trekId);
      const j = ids.indexOf(otherTrekId);
      if (i === -1 || j === -1) return prev;
      [ids[i], ids[j]] = [ids[j], ids[i]];
      return { ...prev, [categorySlug]: ids };
    });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setSaving(true);

    // Upload pending logo to Cloudinary first
    const uploadedId = await logoUploadRef.current?.save() ?? null;

    const fd = new FormData(form);
    fd.set("navigation", JSON.stringify(navItems));
    fd.set("categoryDropdownTreks", JSON.stringify(selectedTreks));
    // topBarContent state is kept in sync by the TipTap editor's onUpdate and
    // is the source of truth for the (controlled) hidden input below.
    fd.set("topBarContent", topBarContent);
    fd.set("logo", uploadedId || logoPublicId);
    fd.set("previousLogo", logo); // pass the original logo for Cloudinary cleanup
    try {
      await updateNavigationSettings(fd);
      setSaving(false);
      router.refresh();
    } catch {
      setSaving(false);
    }
  }

  const filteredCategories = categorySearch
    ? treksByCategory.filter(
        (cat) =>
          cat.name.toLowerCase().includes(categorySearch.toLowerCase()) ||
          cat.treks.some((t) => t.title.toLowerCase().includes(categorySearch.toLowerCase()))
      )
    : treksByCategory;

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-8">
      {/* Logo Section */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 text-lg">🖼️</div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Site Logo</h2>
            <p className="text-xs text-slate-400">Upload or set the logo displayed in the navigation bar.</p>
          </div>
        </div>
        <div className="flex items-start gap-6">
          <div className="w-48 shrink-0">
            <ImageUpload ref={logoUploadRef} value={logoPublicId} onChange={setLogoPublicId} label="" folder="mardi-treks" />
          </div>
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-500 mb-1.5">
              Or enter Cloudinary Public ID
            </label>
            <input
              name="logo"
              value={logoPublicId}
              onChange={(e) => {
                setLogoPublicId(e.target.value);
              }}
              placeholder="e.g. mardi-treks/logo"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-mono focus:border-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-100"
            />
            <p className="mt-1 text-xs text-slate-400">
              Leave empty to use the default Mountain icon.
            </p>
          </div>
        </div>
      </section>

      {/* Top Bar Content */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600 text-lg">📋</div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Header Top Bar</h2>
            <p className="text-xs text-slate-400">
              Content shown above the main navigation bar (license numbers, links, etc.). Use the rich text editor below.
            </p>
          </div>
        </div>
        <div>
          <TopBarEditor initialContent={initialTopBarContent || ""} onChange={setTopBarContent} />
          {/* Controlled by React state — React 19 resets uncontrolled inputs'
              manually-set values on re-render, which was wiping the editor HTML. */}
          <input id="topBarContentInput" type="hidden" name="topBarContent" value={topBarContent} readOnly />
        </div>
      </section>

      {/* Navigation Items */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 text-lg">🧭</div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Top Navigation Links</h2>
              <p className="text-xs text-slate-400">
                Manage the top-level links in the navigation bar. Category dropdown treks are configured below.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={addNavItem}
            className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100 transition-colors"
          >
            <Plus className="h-3 w-3" /> Add Link
          </button>
        </div>

        {navItems.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border-2 border-dashed border-slate-200 py-8">
            <Menu className="h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-medium text-slate-500">No navigation links</p>
            <p className="text-xs text-slate-400">Click &quot;Add Link&quot; to create one.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {navItems.map((item, i) => (
              <div
                key={i}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3"
              >
                <GripVertical className="h-4 w-4 text-slate-300 shrink-0" />
                <input
                  type="text"
                  value={item.label}
                  onChange={(e) => updateNavItem(i, "label", e.target.value)}
                  placeholder="Label (e.g. Treks)"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-100"
                />
                <input
                  type="text"
                  value={item.href}
                  onChange={(e) => updateNavItem(i, "href", e.target.value)}
                  placeholder="/path"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono focus:border-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-100"
                />
                <button
                  type="button"
                  onClick={() => removeNavItem(i)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
        <input type="hidden" name="navigation" value={JSON.stringify(navItems)} />
      </section>

      {/* Category Dropdown Treks */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 text-lg">📂</div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Category Dropdown Treks</h2>
            <p className="text-xs text-slate-400">
              For each category, select which treks appear in the dropdown menu and set their order. Unchecked treks are hidden from the dropdown.
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={categorySearch}
            onChange={(e) => setCategorySearch(e.target.value)}
            placeholder="Search categories or treks..."
            className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm placeholder-slate-400 focus:border-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-100"
          />
        </div>

        {filteredCategories.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border-2 border-dashed border-slate-200 py-10">
            <p className="text-sm font-medium text-slate-500">No categories found</p>
            <p className="text-xs text-slate-400">Create categories with published treks first.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredCategories.map((cat) => {
              const isExpanded = expandedCategories[cat.slug] ?? true;
              const selected = selectedTreks[cat.slug] || [];
              const allSelected = cat.treks.length > 0 && selected.length === cat.treks.length;
              const someSelected = selected.length > 0 && !allSelected;

              // Ordered selected treks
              const orderedSelected = selected
                .map((id) => cat.treks.find((t) => t.id === id))
                .filter(Boolean) as TrekItem[];

              // Unselected treks
              const unselectedTreks = cat.treks.filter((t) => !selected.includes(t.id));

              return (
                <div
                  key={cat.slug}
                  className="rounded-xl border border-slate-200 overflow-hidden"
                >
                  {/* Category Header */}
                  <button
                    type="button"
                    onClick={() => toggleCategory(cat.slug)}
                    className="flex w-full items-center gap-3 bg-slate-50/80 px-4 py-3 text-left transition-colors hover:bg-slate-100"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    )}
                    <span className="text-lg">{cat.icon || "📁"}</span>
                    <span className="flex-1 text-sm font-semibold text-slate-900">{cat.name}</span>
                    <span className="text-xs text-slate-400">
                      {cat.treks.length} treks · {selected.length} in dropdown
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-slate-200">
                      {/* ── Selected treks, in the order the site dropdown lists them ── */}
                      {orderedSelected.length > 0 && (
                        <div>
                          <div className="flex flex-wrap items-center gap-2 bg-teal-50/60 px-4 py-2">
                            <span className="text-xs font-semibold text-teal-700">
                              📌 In dropdown ({orderedSelected.length})
                            </span>
                            <span className="ml-auto text-[11px] text-teal-700/70">
                              Use the arrows to set the order
                            </span>
                          </div>
                          <div className="divide-y divide-slate-100 border-t border-slate-200">
                            {orderedSelected.map((trek, ti) => (
                              <div
                                key={trek.id}
                                className="flex items-center gap-2 bg-teal-50/30 px-4 py-2.5"
                              >
                                <OrderArrows
                                  label={trek.title}
                                  upDisabled={ti === 0}
                                  downDisabled={ti === orderedSelected.length - 1}
                                  onUp={() => swapDropdownTreks(cat.slug, trek.id, orderedSelected[ti - 1].id)}
                                  onDown={() => swapDropdownTreks(cat.slug, trek.id, orderedSelected[ti + 1].id)}
                                />

                                {/* Order number badge (position in the dropdown) */}
                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-teal-100 text-[11px] font-bold text-teal-700">
                                  {ti + 1}
                                </div>

                                {/* Trek info */}
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-slate-900 truncate">
                                    {trek.title}
                                  </p>
                                  <p className="text-xs text-slate-400">
                                    {trek.duration} days · ${trek.price}
                                  </p>
                                </div>

                                {/* Deselect (remove from dropdown) */}
                                <button
                                  type="button"
                                  onClick={() => toggleTrekSelection(cat.slug, trek.id)}
                                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
                                  title="Remove from dropdown"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* ── Unselected / Available Treks ── */}
                      {unselectedTreks.length > 0 && (
                        <div className="divide-y divide-slate-100">
                          <div className="flex items-center gap-2 px-4 py-2">
                            <span className="text-xs font-medium text-slate-400">
                              Available treks ({unselectedTreks.length})
                            </span>
                            {orderedSelected.length > 0 && (
                              <button
                                type="button"
                                onClick={() => toggleAllTreks(cat.slug)}
                                className="ml-auto text-xs text-teal-600 hover:text-teal-700 font-medium"
                              >
                                Select all
                              </button>
                            )}
                          </div>
                          {unselectedTreks.map((trek) => (
                            <label
                              key={trek.id}
                              className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 cursor-pointer transition-colors"
                            >
                              <input
                                type="checkbox"
                                checked={false}
                                onChange={() => toggleTrekSelection(cat.slug, trek.id)}
                                className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-slate-900 truncate">
                                  {trek.title}
                                </p>
                                <p className="text-xs text-slate-400">
                                  {trek.duration} days · ${trek.price}
                                </p>
                              </div>
                              <span className="text-[10px] text-slate-400">Add</span>
                            </label>
                          ))}
                        </div>
                      )}

                      {/* Empty states */}
                      {orderedSelected.length === 0 && unselectedTreks.length === 0 && (
                        <p className="px-4 py-4 text-xs text-slate-400 text-center">
                          No published treks in this category.
                        </p>
                      )}
                      {orderedSelected.length === 0 && unselectedTreks.length > 0 && (
                        <div className="flex items-center justify-center gap-2 px-4 py-2 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => toggleAllTreks(cat.slug)}
                            className="text-xs font-medium text-teal-600 hover:text-teal-700"
                          >
                            Add all {unselectedTreks.length} treks to dropdown
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <input type="hidden" name="categoryDropdownTreks" value={JSON.stringify(selectedTreks)} />
      </section>

      {/* Save */}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:from-teal-600 hover:to-teal-700 hover:shadow-md disabled:opacity-50 inline-flex items-center gap-2"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saving ? "Saving..." : "Save Navigation Settings"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin")}
          className="rounded-xl border border-slate-200 px-6 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

// ── Up / Down order buttons ─────────────────────────────────────────
function OrderArrows({
  label,
  upDisabled,
  downDisabled,
  onUp,
  onDown,
}: {
  label: string;
  upDisabled: boolean;
  downDisabled: boolean;
  onUp: () => void;
  onDown: () => void;
}) {
  const className =
    "flex h-4 w-4 items-center justify-center rounded text-slate-400 hover:bg-slate-200 hover:text-slate-600 disabled:opacity-20 disabled:cursor-not-allowed";
  return (
    <div className="flex flex-col gap-0.5 shrink-0">
      <button type="button" onClick={onUp} disabled={upDisabled} aria-label={`Move ${label} up`} className={className}>▲</button>
      <button type="button" onClick={onDown} disabled={downDisabled} aria-label={`Move ${label} down`} className={className}>▼</button>
    </div>
  );
}

// ── Top Bar Rich Text Editor ────────────────────────────────────────
function TopBarEditor({ initialContent, onChange }: { initialContent: string; onChange: (html: string) => void }) {
  const [mounted, setMounted] = useState(false);
  const editor = useEditor({
    extensions: [StarterKit.configure({ link: false }), Link.configure({ openOnClick: false })],
    content: initialContent,
    editorProps: {
      attributes: { class: "prose prose-sm max-w-none focus:outline-none min-h-[120px] px-4 py-3" },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  useEffect(() => { startTransition(() => setMounted(true)); }, []);

  if (!mounted || !editor) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center min-h-[160px]">
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-3 py-2">
        <button type="button" onClick={() => editor.chain().focus().toggleBold().run()}
          className={`rounded px-2 py-1 text-xs font-medium transition-colors ${editor.isActive("bold") ? "bg-slate-200 text-slate-800" : "text-slate-500 hover:bg-slate-100"}`}>B</button>
        <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`rounded px-2 py-1 text-xs font-medium transition-colors ${editor.isActive("italic") ? "bg-slate-200 text-slate-800" : "text-slate-500 hover:bg-slate-100"}`}>I</button>
        <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`rounded px-2 py-1 text-xs font-medium transition-colors ${editor.isActive("bulletList") ? "bg-slate-200 text-slate-800" : "text-slate-500 hover:bg-slate-100"}`}>• List</button>
        <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`rounded px-2 py-1 text-xs font-medium transition-colors ${editor.isActive("orderedList") ? "bg-slate-200 text-slate-800" : "text-slate-500 hover:bg-slate-100"}`}>1. List</button>
        <span className="mx-1 h-4 w-px bg-slate-200" />
        <button type="button" onClick={() => {
          const url = window.prompt("Enter URL:");
          if (url) editor.chain().focus().setLink({ href: url }).run();
        }}
          className={`rounded px-2 py-1 text-xs font-medium transition-colors ${editor.isActive("link") ? "bg-sky-100 text-sky-700" : "text-slate-500 hover:bg-slate-100"}`}>🔗 Link</button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
