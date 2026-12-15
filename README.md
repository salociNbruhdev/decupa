# Decupa

Aplicativo de decupagem para Android, projetado para uso na vertical. Permite importar vídeos, visualizar miniaturas e a forma de onda, marcar trechos, arrastar a timeline, ajustar os limites à esquerda e à direita dividir no cursor e compartilhar uma lista de cortes em TXT.

O APK de teste está disponível em [GitHub Releases](https://github.com/salociNbruhdev/decupa/releases/latest). Requer Android 6.0 ou superior. Esta versão não exporta um vídeo já cortado; os cortes são marcações para decupagem. A compatibilidade com formatos de vídeo e áudio depende do dispositivo.

## Executar no navegador

```sh
npm ci
npm run dev
```

## Gerar APK de teste

É necessário instalar o Android SDK e o JDK 21. Configure `ANDROID_HOME` com o caminho do SDK e execute:

```sh
npm ci
npm run build
npx cap sync android
cd android
./gradlew :app:assembleDebug
```

O APK será gerado em `android/app/build/outputs/apk/debug/app-debug.apk`. Para uma distribuição de produção é necessário configurar uma assinatura de release própria.
