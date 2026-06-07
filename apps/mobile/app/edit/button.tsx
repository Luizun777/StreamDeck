import { useState, type ReactNode } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import type {
  ActionType,
  ButtonAction,
  ButtonConfig,
  MediaAction,
  ObsAction,
  ProfileConfig,
} from "@streamdesck/protocol";
import { categoryColor, layout, radii, spacing, typography, useTheme } from "../../src/theme";
import { useConnection } from "../../src/connection/store";
import { ButtonIcon, Icon } from "../../src/ui/Icon";

const TYPES: [ActionType, string][] = [
  ["hotkey", "Atajo"],
  ["launch", "App/URL"],
  ["obs", "OBS"],
  ["media", "Media"],
];
const OBS_OPS: [ObsAction["op"], string][] = [
  ["setScene", "Escena"],
  ["toggleRecord", "Grabar"],
  ["startRecord", "Iniciar grab."],
  ["stopRecord", "Parar grab."],
  ["toggleStream", "Stream"],
  ["startStream", "Iniciar stream"],
  ["stopStream", "Parar stream"],
  ["muteSource", "Mutear fuente"],
];
const MEDIA_OPS: [MediaAction["op"], string][] = [
  ["playPause", "Play/Pausa"],
  ["next", "Siguiente"],
  ["previous", "Anterior"],
  ["stop", "Stop"],
  ["volumeUp", "Vol +"],
  ["volumeDown", "Vol −"],
  ["mute", "Mute"],
];
const COLORS = ["#A78BFA", "#38BDF8", "#FB7185", "#34D399", "#FBBF24", "#F87171", "#4C8DFF"];
const ICONS = [
  "layers",
  "gamepad",
  "circle",
  "radio",
  "mic",
  "camera",
  "video",
  "play",
  "skipForward",
  "skipBack",
  "volume2",
  "volumeX",
  "scissors",
  "repeat",
  "bookmark",
  "globe",
  "bell",
  "folderOpen",
  "screenShare",
  "hand",
  "monitor",
  "appWindow",
  "fileText",
  "lock",
  "music",
];

const needsObsTarget = (op: ObsAction["op"]) => op === "setScene" || op === "muteSource";

// --- Atajos de teclado: normalización y etiquetas legibles ----------------
const MODIFIERS = ["control", "alt", "shift", "meta"] as const;
const MOD_LABEL: Record<string, string> = {
  control: "Ctrl",
  alt: "Alt",
  shift: "Shift",
  meta: "Win",
};
/** Chips de acceso rápido: flechas + teclas especiales comunes. */
const QUICK_KEYS: { key: string; label: string }[] = [
  { key: "arrowleft", label: "←" },
  { key: "arrowup", label: "↑" },
  { key: "arrowdown", label: "↓" },
  { key: "arrowright", label: "→" },
  { key: "enter", label: "↵" },
  { key: "escape", label: "Esc" },
  { key: "tab", label: "Tab" },
  { key: "delete", label: "Del" },
  { key: "backspace", label: "⌫" },
  { key: "space", label: "Esp" },
];
const KEY_ALIASES: Record<string, string> = {
  ctrl: "control",
  ctl: "control",
  control: "control",
  cmd: "meta",
  command: "meta",
  win: "meta",
  super: "meta",
  meta: "meta",
  option: "alt",
  alt: "alt",
  shift: "shift",
  return: "enter",
  esc: "escape",
  del: "delete",
  bksp: "backspace",
  bs: "backspace",
  left: "arrowleft",
  right: "arrowright",
  up: "arrowup",
  down: "arrowdown",
  arrowleft: "arrowleft",
  arrowright: "arrowright",
  arrowup: "arrowup",
  arrowdown: "arrowdown",
};
/** Normaliza un token de tecla a su nombre canónico (en minúsculas). */
function normKey(raw: string): string {
  const t = raw.trim().toLowerCase();
  return KEY_ALIASES[t] ?? t;
}
/** Etiqueta legible de una tecla (Ctrl, ←, F5, C, Esp…). */
function keyLabel(token: string): string {
  if (MOD_LABEL[token]) return MOD_LABEL[token];
  if (token === "arrowleft") return "←";
  if (token === "arrowright") return "→";
  if (token === "arrowup") return "↑";
  if (token === "arrowdown") return "↓";
  if (token === "enter") return "↵";
  if (token === "escape") return "Esc";
  if (token === "tab") return "Tab";
  if (token === "delete") return "Del";
  if (token === "backspace") return "⌫";
  if (token === "space") return "Esp";
  if (token.length === 1) return token.toUpperCase();
  if (/^f\d{1,2}$/.test(token)) return token.toUpperCase();
  return token.charAt(0).toUpperCase() + token.slice(1);
}
/** Reordena: modificadores primero (en orden fijo), luego el resto; sin duplicados. */
function orderKeys(keys: string[]): string[] {
  const seen = new Set<string>();
  const mods: string[] = [];
  const rest: string[] = [];
  for (const k of keys) {
    if (seen.has(k)) continue;
    seen.add(k);
    if ((MODIFIERS as readonly string[]).includes(k)) mods.push(k);
    else rest.push(k);
  }
  mods.sort((a, b) => MODIFIERS.indexOf(a as never) - MODIFIERS.indexOf(b as never));
  return [...mods, ...rest];
}

function findButton(profile: ProfileConfig | null, id: string): ButtonConfig | undefined {
  for (const page of profile?.pages ?? []) {
    const b = page.buttons.find((x) => x.id === id);
    if (b) return b;
  }
  return undefined;
}

export default function ButtonEditor() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ pageId: string; buttonId?: string }>();
  const { profile, sendEdit, apps, requestApps } = useConnection();
  const [showApps, setShowApps] = useState(false);
  const [appQuery, setAppQuery] = useState("");

  const pageId = params.pageId;
  const buttonId = params.buttonId;
  const existing = buttonId ? findButton(profile, buttonId) : undefined;
  const existingAction = existing?.action;

  const [type, setType] = useState<ActionType>(existingAction?.type ?? "hotkey");
  const [label, setLabel] = useState(existing?.label ?? "");
  const [color, setColor] = useState<string | undefined>(existing?.color);
  const [icon, setIcon] = useState<string | undefined>(existing?.icon);
  const [keys, setKeys] = useState<string[]>(
    existingAction?.type === "hotkey" ? existingAction.keys : [],
  );
  const [target, setTarget] = useState(
    existingAction?.type === "launch"
      ? existingAction.target
      : existingAction?.type === "obs"
        ? (existingAction.target ?? "")
        : "",
  );
  const [obsOp, setObsOp] = useState<ObsAction["op"]>(
    existingAction?.type === "obs" ? existingAction.op : "setScene",
  );
  const [mediaOp, setMediaOp] = useState<MediaAction["op"]>(
    existingAction?.type === "media" ? existingAction.op : "playPause",
  );

  const dot = color ?? categoryColor(type, theme);

  const valid =
    label.trim().length > 0 &&
    (type === "hotkey"
      ? keys.length > 0
      : type === "launch"
        ? target.trim().length > 0
        : type === "obs"
          ? !needsObsTarget(obsOp) || target.trim().length > 0
          : true);

  function buildAction(): ButtonAction {
    switch (type) {
      case "hotkey":
        return { type: "hotkey", keys };
      case "launch":
        return { type: "launch", target: target.trim() };
      case "obs":
        return needsObsTarget(obsOp)
          ? { type: "obs", op: obsOp, target: target.trim() }
          : { type: "obs", op: obsOp };
      case "media":
        return { type: "media", op: mediaOp };
    }
  }

  function onSave() {
    if (!valid) return;
    const id = existing?.id ?? `btn-${Math.random().toString(36).slice(2, 9)}`;
    const button: ButtonConfig = { id, label: label.trim(), icon, color, action: buildAction() };
    sendEdit({ t: "layout:upsertButton", pageId, button });
    router.back();
  }

  function onDelete() {
    if (!buttonId) return;
    sendEdit({ t: "layout:deleteButton", pageId, buttonId });
    router.back();
  }

  async function pickFromGallery() {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Permiso", "StreamDesck necesita acceso a tus fotos.");
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
      });
      if (res.canceled || !res.assets?.length) return;
      const manip = await ImageManipulator.manipulateAsync(
        res.assets[0].uri,
        [{ resize: { width: 128, height: 128 } }],
        { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true },
      );
      if (manip.base64) setIcon(`data:image/jpeg;base64,${manip.base64}`);
    } catch (e) {
      Alert.alert("Galería", e instanceof Error ? e.message : "No se pudo cargar la imagen.");
    }
  }

  function openApps() {
    requestApps();
    setShowApps(true);
  }
  function pickApp(app: { name: string; target: string }) {
    setTarget(app.target);
    if (!label.trim()) setLabel(app.name.slice(0, 20));
    if (!icon) setIcon("appWindow");
    setShowApps(false);
  }

  const inputStyle = {
    height: 48,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.s4,
    backgroundColor: theme.colors.bg.surface,
    borderWidth: 1,
    borderColor: theme.colors.border.strong,
    color: theme.colors.text.high,
    fontSize: 15,
  } as const;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.bg.background }}
      contentContainerStyle={{
        padding: layout.screenPadding,
        paddingTop: insets.top + spacing.s4,
        paddingBottom: insets.bottom + spacing.s8,
        gap: spacing.s4,
      }}
    >
      <StatusBar style="light" />

      {/* Vista previa */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.s3 }}>
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: radii.md,
            backgroundColor: theme.colors.bg.surface,
            borderWidth: 1,
            borderColor: theme.colors.border.default,
            padding: spacing.s2,
          }}
        >
          <View style={{ height: 10, flexDirection: "row", justifyContent: "flex-end" }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} />
          </View>
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <ButtonIcon icon={icon} size={24} color={dot} />
          </View>
          <Text
            numberOfLines={1}
            style={{ ...typography.label, color: theme.colors.text.high, textAlign: "center" }}
          >
            {label || "Botón"}
          </Text>
        </View>
        <Text style={{ ...typography.h2, color: theme.colors.text.high }}>
          {existing ? "Editar botón" : "Nuevo botón"}
        </Text>
      </View>

      <Field label="Tipo de acción">
        <Chips options={TYPES} value={type} onSelect={setType} />
      </Field>

      {type === "hotkey" && (
        <Field label="Combinación de teclas">
          <HotkeyField keys={keys} onChange={setKeys} />
        </Field>
      )}

      {type === "launch" && (
        <Field label="App, archivo o URL">
          <TextInput
            value={target}
            onChangeText={setTarget}
            placeholder="https://… o ruta de la app"
            placeholderTextColor={theme.colors.text.disabled}
            autoCapitalize="none"
            autoCorrect={false}
            style={inputStyle}
          />
          <Pressable
            onPress={openApps}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.s2,
              marginTop: spacing.s2,
              padding: spacing.s3,
              borderRadius: radii.sm,
              backgroundColor: theme.colors.bg.surface,
              borderWidth: 1,
              borderColor: theme.colors.border.default,
            }}
          >
            <Icon name="appWindow" size={18} color={theme.colors.primary} />
            <Text style={{ ...typography.bodyStrong, color: theme.colors.text.high }}>
              Elegir app de mi PC
            </Text>
          </Pressable>
          {showApps && (
            <View style={{ gap: spacing.s2, marginTop: spacing.s2 }}>
              <TextInput
                value={appQuery}
                onChangeText={setAppQuery}
                placeholder="Buscar app…"
                placeholderTextColor={theme.colors.text.disabled}
                autoCapitalize="none"
                style={inputStyle}
              />
              {apps.length === 0 ? (
                <Text style={{ ...typography.caption, color: theme.colors.text.medium }}>
                  Pidiendo la lista de apps a la PC…
                </Text>
              ) : (
                apps
                  .filter((a) => a.name.toLowerCase().includes(appQuery.trim().toLowerCase()))
                  .slice(0, 40)
                  .map((app) => (
                    <Pressable
                      key={app.target}
                      onPress={() => pickApp(app)}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: spacing.s3,
                        padding: spacing.s3,
                        borderRadius: radii.sm,
                        backgroundColor: theme.colors.bg.surface,
                        borderWidth: 1,
                        borderColor: theme.colors.border.default,
                      }}
                    >
                      <Icon name="appWindow" size={18} color={theme.colors.category.launch} />
                      <Text
                        numberOfLines={1}
                        style={{ ...typography.body, color: theme.colors.text.high, flex: 1 }}
                      >
                        {app.name}
                      </Text>
                    </Pressable>
                  ))
              )}
            </View>
          )}
        </Field>
      )}

      {type === "obs" && (
        <>
          <Field label="Operación de OBS">
            <Chips options={OBS_OPS} value={obsOp} onSelect={setObsOp} />
          </Field>
          {needsObsTarget(obsOp) && (
            <Field label={obsOp === "setScene" ? "Nombre de la escena" : "Nombre de la fuente"}>
              <TextInput
                value={target}
                onChangeText={setTarget}
                placeholder={obsOp === "setScene" ? "Gameplay" : "Mic/Aux"}
                placeholderTextColor={theme.colors.text.disabled}
                style={inputStyle}
              />
            </Field>
          )}
        </>
      )}

      {type === "media" && (
        <Field label="Control multimedia">
          <Chips options={MEDIA_OPS} value={mediaOp} onSelect={setMediaOp} />
        </Field>
      )}

      <Field label="Etiqueta">
        <TextInput
          value={label}
          onChangeText={setLabel}
          placeholder="Silenciar mic"
          placeholderTextColor={theme.colors.text.disabled}
          maxLength={20}
          style={inputStyle}
        />
      </Field>

      <Field label="Color">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.s2 }}>
          <Swatch selected={color === undefined} onPress={() => setColor(undefined)} auto />
          {COLORS.map((c) => (
            <Swatch key={c} color={c} selected={color === c} onPress={() => setColor(c)} />
          ))}
        </View>
      </Field>

      <Field label="Ícono">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.s2 }}>
          {/* Galería: usar una foto del dispositivo */}
          <Pressable
            onPress={pickFromGallery}
            accessibilityLabel="Elegir imagen de la galería"
            style={{
              width: 46,
              height: 46,
              borderRadius: radii.sm,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: theme.colors.bg.surface,
              borderWidth: 1,
              borderColor: icon?.startsWith("data:")
                ? theme.colors.primary
                : theme.colors.border.strong,
              borderStyle: icon?.startsWith("data:") ? "solid" : "dashed",
              overflow: "hidden",
            }}
          >
            {icon?.startsWith("data:") ? (
              <ButtonIcon icon={icon} size={44} radius={6} />
            ) : (
              <Icon name="camera" size={20} color={theme.colors.text.medium} />
            )}
          </Pressable>
          {ICONS.map((name) => {
            const sel = icon === name;
            return (
              <Pressable
                key={name}
                onPress={() => setIcon(sel ? undefined : name)}
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: radii.sm,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: sel ? theme.colors.primary : theme.colors.bg.surface,
                  borderWidth: 1,
                  borderColor: sel ? theme.colors.primary : theme.colors.border.default,
                }}
              >
                <Icon name={name} size={22} color={sel ? "#FFFFFF" : theme.colors.text.medium} />
              </Pressable>
            );
          })}
        </View>
        <Text style={{ ...typography.caption, color: theme.colors.text.disabled }}>
          Toca la cámara para usar una foto de tu galería como ícono.
        </Text>
      </Field>

      <View style={{ flexDirection: "row", gap: spacing.s3, marginTop: spacing.s4 }}>
        <Action label="Cancelar" onPress={() => router.back()} kind="ghost" />
        <Action label="Guardar" onPress={onSave} kind="primary" disabled={!valid} />
      </View>
      {existing && <Action label="Eliminar botón" onPress={onDelete} kind="danger" />}
    </ScrollView>
  );
}

/**
 * Editor de combinación de teclas: chips de modificadores (Ctrl, Alt, Shift,
 * Win) que se activan al tocarlos + un input donde los tags se concatenan con
 * "+" automático. Al escribir una tecla (o tocar un modificador) se inserta el
 * "+" solo. Cada tag se quita tocándolo. El array emitido siempre refleja los
 * tags confirmados + lo que se está escribiendo, así que se guarda sin pasos
 * extra. Ej.: Ctrl + Alt + C.
 */
function HotkeyField({ keys, onChange }: { keys: string[]; onChange: (keys: string[]) => void }) {
  const { theme } = useTheme();
  const [committed, setCommitted] = useState<string[]>(() => orderKeys(keys));
  const [pending, setPending] = useState("");

  function emit(next: string[], pend: string) {
    const p = normKey(pend);
    onChange(orderKeys(p ? [...next, p] : next));
  }
  function setBoth(next: string[], pend: string) {
    const ordered = orderKeys(next);
    setCommitted(ordered);
    setPending(pend);
    emit(ordered, pend);
  }
  function toggleKey(key: string) {
    if (committed.includes(key))
      setBoth(
        committed.filter((k) => k !== key),
        pending,
      );
    else setBoth([...committed, key], pending);
  }
  function onChangeText(t: string) {
    if (/[+,\s]/.test(t)) {
      // Separador → confirma los tokens completos; el resto queda escribiéndose.
      const parts = t.split(/[+,\s]+/);
      const last = parts.pop() ?? "";
      setBoth([...committed, ...parts.map(normKey).filter(Boolean)], last);
    } else {
      setPending(t);
      emit(committed, t);
    }
  }
  function commitPending() {
    const tok = normKey(pending);
    if (tok) setBoth([...committed, tok], "");
  }
  function onKeyPress(e: { nativeEvent: { key: string } }) {
    if (e.nativeEvent.key === "Backspace" && pending === "" && committed.length > 0) {
      setBoth(committed.slice(0, -1), "");
    }
  }

  const Plus = (key: string) => (
    <Text key={key} style={{ ...typography.bodyStrong, color: theme.colors.text.medium }}>
      +
    </Text>
  );
  const tokenEls: ReactNode[] = [];
  committed.forEach((tok, i) => {
    if (i > 0) tokenEls.push(Plus(`p${i}`));
    tokenEls.push(
      <Pressable
        key={tok}
        onPress={() =>
          setBoth(
            committed.filter((k) => k !== tok),
            pending,
          )
        }
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: spacing.s3,
          paddingVertical: 6,
          borderRadius: radii.full,
          backgroundColor: theme.colors.category.hotkey + "22",
          borderWidth: 1,
          borderColor: theme.colors.category.hotkey,
        }}
      >
        <Text style={{ ...typography.label, color: theme.colors.text.high }}>{keyLabel(tok)}</Text>
        <Icon name="x" size={12} color={theme.colors.text.medium} />
      </Pressable>,
    );
  });
  if (committed.length > 0) tokenEls.push(Plus("p-input"));

  return (
    <View style={{ gap: spacing.s2 }}>
      {/* Caja del combo: tags + "+" automáticos + input para la tecla final */}
      <View
        style={{
          minHeight: 48,
          borderRadius: radii.sm,
          paddingHorizontal: spacing.s3,
          paddingVertical: spacing.s2,
          backgroundColor: theme.colors.bg.surface,
          borderWidth: 1,
          borderColor: theme.colors.border.strong,
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: spacing.s2,
        }}
      >
        {tokenEls}
        <TextInput
          value={pending}
          onChangeText={onChangeText}
          onSubmitEditing={commitPending}
          onBlur={commitPending}
          onKeyPress={onKeyPress}
          placeholder={committed.length ? "tecla" : "escribe o toca un modificador"}
          placeholderTextColor={theme.colors.text.disabled}
          autoCapitalize="none"
          autoCorrect={false}
          blurOnSubmit={false}
          style={{ flexGrow: 1, minWidth: 90, color: theme.colors.text.high, fontSize: 15 }}
        />
      </View>

      {/* Chips de modificadores (toggle) */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.s2 }}>
        {MODIFIERS.map((m) => {
          const active = committed.includes(m);
          return (
            <Pressable
              key={m}
              onPress={() => toggleKey(m)}
              style={{
                paddingHorizontal: spacing.s4,
                paddingVertical: spacing.s2,
                borderRadius: radii.full,
                backgroundColor: active ? theme.colors.category.hotkey : theme.colors.bg.surface,
                borderWidth: 1,
                borderColor: active ? theme.colors.category.hotkey : theme.colors.border.default,
              }}
            >
              <Text
                style={{
                  ...typography.label,
                  color: active ? "#FFFFFF" : theme.colors.text.medium,
                }}
              >
                {MOD_LABEL[m]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Chips de flechas + teclas especiales (toggle) */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.s2 }}>
        {QUICK_KEYS.map(({ key, label: qLabel }) => {
          const active = committed.includes(key);
          return (
            <Pressable
              key={key}
              onPress={() => toggleKey(key)}
              style={{
                paddingHorizontal: spacing.s3,
                paddingVertical: spacing.s2,
                borderRadius: radii.full,
                backgroundColor: active ? theme.colors.category.hotkey : theme.colors.bg.surface,
                borderWidth: 1,
                borderColor: active ? theme.colors.category.hotkey : theme.colors.border.default,
              }}
            >
              <Text
                style={{
                  ...typography.label,
                  color: active ? "#FFFFFF" : theme.colors.text.medium,
                }}
              >
                {qLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={{ ...typography.caption, color: theme.colors.text.disabled }}>
        Toca modificadores o flechas, o escribe una tecla (ej. Ctrl + ←). Toca un tag para
        quitarlo.
      </Text>
    </View>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  const { theme } = useTheme();
  return (
    <View style={{ gap: spacing.s2 }}>
      <Text style={{ ...typography.label, color: theme.colors.text.medium }}>{label}</Text>
      {children}
    </View>
  );
}

function Chips<T extends string>({
  options,
  value,
  onSelect,
}: {
  options: [T, string][];
  value: T;
  onSelect: (v: T) => void;
}) {
  const { theme } = useTheme();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.s2 }}>
      {options.map(([key, label]) => {
        const sel = key === value;
        return (
          <Pressable
            key={key}
            onPress={() => onSelect(key)}
            style={{
              paddingHorizontal: spacing.s4,
              paddingVertical: spacing.s2,
              borderRadius: radii.full,
              backgroundColor: sel ? theme.colors.primary : theme.colors.bg.surface,
              borderWidth: 1,
              borderColor: sel ? theme.colors.primary : theme.colors.border.default,
            }}
          >
            <Text
              style={{ ...typography.label, color: sel ? "#FFFFFF" : theme.colors.text.medium }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Swatch({
  color,
  selected,
  onPress,
  auto,
}: {
  color?: string;
  selected: boolean;
  onPress: () => void;
  auto?: boolean;
}) {
  const { theme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={{
        width: 40,
        height: 40,
        borderRadius: radii.md,
        backgroundColor: color ?? theme.colors.bg.surface,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? theme.colors.text.high : theme.colors.border.default,
      }}
    >
      {auto && <Text style={{ ...typography.caption, color: theme.colors.text.medium }}>Auto</Text>}
    </Pressable>
  );
}

function Action({
  label,
  onPress,
  kind,
  disabled,
}: {
  label: string;
  onPress: () => void;
  kind: "primary" | "ghost" | "danger";
  disabled?: boolean;
}) {
  const { theme } = useTheme();
  const bg =
    kind === "primary"
      ? theme.colors.primary
      : kind === "danger"
        ? "transparent"
        : theme.colors.bg.surface;
  const fg =
    kind === "primary"
      ? "#FFFFFF"
      : kind === "danger"
        ? theme.colors.error
        : theme.colors.text.high;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={{
        flex: kind === "danger" ? undefined : 1,
        minHeight: 48,
        borderRadius: radii.md,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: bg,
        borderWidth: kind === "danger" ? 1 : 0,
        borderColor: theme.colors.error,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Text style={{ ...typography.bodyStrong, color: fg }}>{label}</Text>
    </Pressable>
  );
}
