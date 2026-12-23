import { router, Stack } from "expo-router";
import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, type TextInputInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { SignInError, signIn, signInAvailable, useSessionNotice } from "@/lib/session";
import { space, useThemeColors } from "@/lib/theme";

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const passwordRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const notice = useSessionNotice();

  const ready = signInAvailable && email.trim().length > 3 && password.length > 0 && !busy;

  const submit = async () => {
    if (!ready) return;
    setBusy(true);
    setProblem(null);
    try {
      await signIn(email.trim().toLowerCase(), password);
      if (router.canGoBack()) router.back();
      else router.replace("/");
    } catch (error) {
      setProblem(
        error instanceof SignInError ? error.message : "Não foi possível entrar. Tente de novo dentro de momentos.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "",
          headerBackTitle: "Voltar",
          headerShadowVisible: false,
          // Só no Quick view: nos telemóveis a barra é a do sistema.
          ...(Platform.OS === "web" ? { headerStyle: { backgroundColor: colors.background } } : {}),
        }}
      />
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[readable, { paddingHorizontal: space.margin, paddingBottom: insets.bottom + space.group }]}
      >
        <Text className="pt-group text-[28px] font-bold leading-[34px] tracking-tight text-primary">FastCRM</Text>
        <Text accessibilityRole="header" className="pt-stack text-[22px] font-semibold leading-[28px] text-foreground">
          Entrar na sua conta
        </Text>
        <Text className="pt-stack text-[15px] leading-[20px] text-muted-foreground">
          Use o email e a palavra-passe com que entra no FastCRM no computador.
        </Text>

        <View className="gap-item pt-group">
          <Input
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            accessibilityLabel="Email"
            keyboardType="email-address"
            textContentType="username"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />
          <Input
            ref={passwordRef}
            value={password}
            onChangeText={setPassword}
            placeholder="Palavra-passe"
            accessibilityLabel="Palavra-passe"
            secureTextEntry
            textContentType="password"
            autoComplete="current-password"
            returnKeyType="go"
            onSubmitEditing={() => void submit()}
          />
          {problem || notice ? (
            <Text accessibilityRole="alert" className="text-[15px] leading-[20px] text-destructive">
              {problem ?? notice}
            </Text>
          ) : null}
          {!signInAvailable ? (
            <Text className="text-[15px] leading-[20px] text-muted-foreground">
              A entrada com a conta FastCRM ainda não está ativa nesta versão da app.
            </Text>
          ) : null}
        </View>

        <Button
          className="mt-group min-h-[52px]"
          disabled={!ready}
          accessibilityState={{ disabled: !ready, busy }}
          style={{ opacity: ready ? 1 : 0.45 }}
          onPress={() => void submit()}
        >
          {busy ? "A entrar…" : "Entrar"}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
