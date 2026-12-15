# Capacitor & WebView ProGuard / R8 Rules
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod <methods>;
}
-keep class com.getcapacitor.** { *; }
-keep class com.whitestein.securestorage.** { *; }
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
