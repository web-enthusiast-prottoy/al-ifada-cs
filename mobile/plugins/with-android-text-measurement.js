const { AndroidConfig, withAndroidStyles } = require("expo/config-plugins");

const textViewStyle = "AcsTextView";

module.exports = function withAndroidTextMeasurement(config) {
  return withAndroidStyles(config, (config) => {
    const { Styles } = AndroidConfig;
    const xml = config.modResults;
    const textView = { name: textViewStyle, parent: "Widget.AppCompat.TextView" };

    // React Native measures text using advances. Android 15+ TextView defaults to
    // glyph bounds for apps targeting API 35+, which can wrap the final glyph.
    Styles.assignStylesValue(xml, {
      add: true,
      parent: textView,
      name: "android:useBoundsForWidth",
      value: "false",
      targetApi: "35",
    });

    for (const name of ["textViewStyle", "android:textViewStyle"]) {
      Styles.assignStylesValue(xml, {
        add: true,
        parent: Styles.getAppThemeGroup(),
        name,
        value: `@style/${textViewStyle}`,
      });
    }

    return config;
  });
};
