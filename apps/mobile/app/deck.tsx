import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { ButtonConfig } from "@streamdesck/protocol";
import {
  classifyLatency,
  layout,
  motion,
  radii,
  spacing,
  transform as tf,
  typography,
  useTheme,
} from "../src/theme";
import { EXAMPLE_PROFILE } from "../src/data/exampleDeck";
import { useConnection } from "../src/connection/store";
import { Icon } from "../src/ui/Icon";
import { TileVisual } from "../src/ui/DeckTile";
import { DraggableDeckGrid } from "../src/ui/DraggableDeckGrid";
import { Spinner, useShake } from "../src/ui/motion";
import { CoachMarks } from "../src/ui/CoachMarks";
import { getCoachSeen, setCoachSeen } from "../src/connection/storage";

const STATUS_LABEL: Record<string, string> = {
  connecting: "Conectando…",
  reconnecting: "Reconectando…",
  disconnected: "Sin conexión",
  error: "Sin conexión",
  idle: "Sin conexión",
};

export default function DeckScreen() {
  const { theme, mode } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const [pageIndex, setPageIndex] = useState(0);
  const [editing, setEditing] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const activeRenameRef = useRef<string | null>(null);

  const {
    profile,
    status,
    latencyMs,
    serverName,
    pressButton,
    forget,
    buttonStates,
    transient,
    sendEdit,
    reconnect,
    toast,
    clearToast,
  } = useConnection();
  const activeProfile = profile ?? EXAMPLE_PROFILE;
  const pageIdx = Math.min(pageIndex, activeProfile.pages.length - 1);
  const page = activeProfile.pages[pageIdx];

  const connected = status === "connected";
  const reconnecting = status === "connecting" || status === "reconnecting";

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(clearToast, 3000);
    return () => clearTimeout(id);
  }, [toast, clearToast]);

  // Coach marks de primeros pasos (solo la primera vez que se conecta).
  const [showCoach, setShowCoach] = useState(false);
  useEffect(() => {
    if (!connected) return;
    let active = true;
    void getCoachSeen().then((seen) => {
      if (active && !seen) setShowCoach(true);
    });
    return () => {
      active = false;
    };
  }, [connected]);
  function dismissCoach() {
    setShowCoach(false);
    void setCoachSeen();
  }

  const latency = classifyLatency(connected ? latencyMs : null, theme);
  const cols = 4;
  const gutter = layout.gridGutter;
  const tile = (width - layout.screenPadding * 2 - gutter * (cols - 1)) / cols;

  async function onForget() {
    await forget();
    router.replace("/pair");
  }

  function openEditor(buttonId?: string) {
    router.push({
      pathname: "/edit/button",
      params: buttonId ? { pageId: page.id, buttonId } : { pageId: page.id },
    });
  }

  function reorder(buttonId: string, toIndex: number) {
    sendEdit({ t: "layout:moveButton", pageId: page.id, buttonId, toIndex });
  }

  function addPage() {
    sendEdit({ t: "layout:addPage", name: "", rows: 4, cols: 4 });
  }

  function startRename(pageId: string, current: string) {
    activeRenameRef.current = pageId;
    setRenamingId(pageId);
    setRenameDraft(current);
  }

  function commitRename(pageId: string) {
    // Guard por ref (síncrono) → evita doble disparo (submit + blur + check).
    if (activeRenameRef.current !== pageId) return;
    activeRenameRef.current = null;
    setRenamingId(null);
    const current = activeProfile.pages.find((p) => p.id === pageId)?.name ?? "";
    const next = renameDraft.trim();
    if (next && next !== current) {
      sendEdit({ t: "layout:renamePage", pageId, name: next });
    }
  }

  function selectPage(index: number, pageId: string) {
    // Si se estaba renombrando otra página, confirma antes de cambiar (no se pierde).
    if (activeRenameRef.current && activeRenameRef.current !== pageId) {
      commitRename(activeRenameRef.current);
    }
    setPageIndex(index);
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg.background, paddingTop: insets.top }}>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />

      <View
        style={{
          height: layout.topBar,
          paddingHorizontal: layout.screenPadding,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Text style={{ ...typography.title, color: theme.colors.text.high }} numberOfLines={1}>
          {serverName ? `${activeProfile.name} · ${serverName}` : activeProfile.name}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.s2 }}>
          {!editing && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: spacing.s2,
                paddingHorizontal: spacing.s3,
                height: 28,
                borderRadius: radii.full,
                backgroundColor: theme.colors.bg.surface,
              }}
            >
              {reconnecting ? (
                <Spinner size={14} color={theme.colors.text.medium} />
              ) : (
                <Icon name={connected ? "wifi" : "wifiOff"} size={14} color={latency.color} />
              )}
              <Text style={{ ...typography.caption, color: theme.colors.text.medium }}>
                {connected
                  ? `${latency.label}${latencyMs != null ? ` · ${latencyMs} ms` : ""}`
                  : (STATUS_LABEL[status] ?? "Sin conexión")}
              </Text>
            </View>
          )}
          <HeaderPill
            label={editing ? "Listo" : "Editar"}
            highlight={editing}
            onPress={() => {
              // Al salir de edición, confirma cualquier renombrado pendiente.
              if (activeRenameRef.current) commitRename(activeRenameRef.current);
              setEditing((e) => !e);
            }}
          />
          {!editing && <HeaderPill label="Salir" onPress={onForget} />}
        </View>
      </View>

      {/* Banner de conexión */}
      {!connected && (
        <View
          style={{
            marginHorizontal: layout.screenPadding,
            marginBottom: spacing.s3,
            padding: spacing.s3,
            borderRadius: radii.md,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: theme.colors.bg.surface,
            borderWidth: 1,
            borderColor: reconnecting ? theme.colors.warning : theme.colors.error,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.s2, flex: 1 }}>
            {reconnecting ? (
              <Spinner size={16} color={theme.colors.warning} />
            ) : (
              <Icon name="wifiOff" size={16} color={theme.colors.error} />
            )}
            <Text style={{ ...typography.caption, color: theme.colors.text.medium, flex: 1 }}>
              {reconnecting ? "Reconectando con la PC…" : "Sin conexión con la PC."}
            </Text>
          </View>
          {!reconnecting && (
            <Pressable
              onPress={reconnect}
              style={{
                paddingHorizontal: spacing.s3,
                paddingVertical: spacing.s2,
                borderRadius: radii.full,
                backgroundColor: theme.colors.primary,
              }}
            >
              <Text style={{ ...typography.label, color: "#FFFFFF" }}>Reconectar</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Selector de páginas */}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: spacing.s2,
          paddingHorizontal: layout.screenPadding,
          paddingBottom: spacing.s3,
        }}
      >
        {activeProfile.pages.map((p, i) => (
          <PageTab
            key={p.id}
            name={p.name}
            active={i === pageIdx}
            editing={editing}
            renaming={renamingId === p.id}
            draft={renameDraft}
            onChangeDraft={setRenameDraft}
            onSelect={() => selectPage(i, p.id)}
            onStartRename={() => startRename(p.id, p.name)}
            onCommit={() => commitRename(p.id)}
          />
        ))}
        {editing && (
          <Pressable
            onPress={addPage}
            style={{
              paddingHorizontal: spacing.s4,
              paddingVertical: spacing.s2,
              borderRadius: radii.full,
              borderWidth: 1,
              borderColor: theme.colors.border.strong,
            }}
          >
            <Text style={{ ...typography.label, color: theme.colors.text.medium }}>+ Página</Text>
          </Pressable>
        )}
      </View>

      {editing ? (
        <DraggableDeckGrid
          buttons={page.buttons}
          cols={cols}
          cell={tile}
          gap={gutter}
          buttonStates={buttonStates}
          transient={transient}
          onReorder={reorder}
          onEditButton={(b) => openEditor(b.id)}
          onAdd={() => openEditor()}
        />
      ) : (
        <ScrollView contentContainerStyle={{ padding: layout.screenPadding, gap: gutter }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: gutter }}>
            {page.buttons.map((btn) => (
              <PlayTile
                key={btn.id}
                button={btn}
                size={tile}
                disabled={!connected}
                active={Boolean(buttonStates[btn.id]?.active)}
                transient={transient[btn.id]}
                onPress={() => pressButton(btn.id)}
              />
            ))}
          </View>
        </ScrollView>
      )}

      {toast && (
        <Toast
          key={toast.message}
          message={toast.message}
          kind={toast.kind}
          bottom={insets.bottom + spacing.s6}
        />
      )}

      {showCoach && <CoachMarks onDone={dismissCoach} />}
    </View>
  );
}

/** Pestaña de página: selecciona al tocar; en edición, tocar la activa la
 *  convierte en un campo para renombrarla (icono de lápiz como pista). */
function PageTab({
  name,
  active,
  editing,
  renaming,
  draft,
  onChangeDraft,
  onSelect,
  onStartRename,
  onCommit,
}: {
  name: string;
  active: boolean;
  editing: boolean;
  renaming: boolean;
  draft: string;
  onChangeDraft: (text: string) => void;
  onSelect: () => void;
  onStartRename: () => void;
  onCommit: () => void;
}) {
  const { theme } = useTheme();

  const pill = {
    paddingHorizontal: spacing.s4,
    paddingVertical: spacing.s2,
    borderRadius: radii.full,
    backgroundColor: active ? theme.colors.primary : theme.colors.bg.surface,
  } as const;

  if (renaming) {
    return (
      <View style={[pill, { flexDirection: "row", alignItems: "center", gap: spacing.s2 }]}>
        <TextInput
          autoFocus
          value={draft}
          onChangeText={onChangeDraft}
          onSubmitEditing={onCommit}
          onBlur={onCommit}
          returnKeyType="done"
          maxLength={24}
          selectTextOnFocus
          placeholder="Nombre"
          placeholderTextColor="rgba(255,255,255,0.6)"
          style={{ ...typography.label, color: "#FFFFFF", minWidth: 70, padding: 0 }}
        />
        <Pressable onPress={onCommit} hitSlop={8}>
          <Icon name="check" size={14} color="#FFFFFF" />
        </Pressable>
      </View>
    );
  }

  return (
    <Pressable onPress={active && editing ? onStartRename : onSelect} style={pill}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Text style={{ ...typography.label, color: active ? "#FFFFFF" : theme.colors.text.medium }}>
          {name}
        </Text>
        {editing && active && <Icon name="pencil" size={12} color="#FFFFFF" />}
      </View>
    </Pressable>
  );
}

function HeaderPill({
  label,
  onPress,
  highlight,
}: {
  label: string;
  onPress: () => void;
  highlight?: boolean;
}) {
  const { theme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        paddingHorizontal: spacing.s3,
        height: 28,
        borderRadius: radii.full,
        justifyContent: "center",
        opacity: pressed ? 0.85 : 1,
        transform: [{ scale: pressed ? 0.96 : 1 }],
        backgroundColor: highlight ? theme.colors.primary : theme.colors.bg.surface,
      })}
    >
      <Text
        style={{ ...typography.caption, color: highlight ? "#FFFFFF" : theme.colors.text.medium }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Tile interactivo en modo normal: press-scale + sacudida en error. */
function PlayTile({
  button,
  size,
  disabled,
  active,
  transient,
  onPress,
}: {
  button: ButtonConfig;
  size: number;
  disabled: boolean;
  active: boolean;
  transient?: "success" | "error";
  onPress: () => void;
}) {
  const [pressed, setPressed] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;
  const shake = useShake(transient === "error");
  const to = (v: number) =>
    Animated.timing(scale, {
      toValue: v,
      duration: motion.duration.instant,
      useNativeDriver: true,
    }).start();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${button.label}, ${button.action.type}`}
      accessibilityState={{ disabled, selected: active }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => {
        setPressed(true);
        to(tf.pressScale);
      }}
      onPressOut={() => {
        setPressed(false);
        to(1);
      }}
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <Animated.View style={{ width: size, transform: [{ translateX: shake }, { scale }] }}>
        <TileVisual button={button} size={size} state={{ active, pressed, transient }} />
      </Animated.View>
    </Pressable>
  );
}

/** Toast con entrada animada (pop-in / fade-up) — sd-fade-up + sd-pop-in. */
function Toast({
  message,
  kind,
  bottom,
}: {
  message: string;
  kind: "error" | "success";
  bottom: number;
}) {
  const { theme } = useTheme();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: 1, useNativeDriver: true, friction: 8, tension: 120 }).start();
  }, [v]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [20, 0] });
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] });
  return (
    <Animated.View
      style={{
        position: "absolute",
        left: layout.screenPadding,
        right: layout.screenPadding,
        bottom,
        padding: spacing.s3,
        borderRadius: radii.md,
        backgroundColor: theme.colors.bg.surfaceElevated,
        borderLeftWidth: 3,
        borderLeftColor: kind === "error" ? theme.colors.error : theme.colors.success,
        opacity: v,
        transform: [{ translateY }, { scale }],
      }}
    >
      <Text style={{ ...typography.body, color: theme.colors.text.high }}>{message}</Text>
    </Animated.View>
  );
}
