// AirPiano for Realtek AMB82-mini + HC-SR04
// TRIG -> D2, ECHO -> D1 through a 5V-to-3.3V divider.
constexpr uint8_t TRIG_PIN = 2;
constexpr uint8_t ECHO_PIN = 1;
void setup() { Serial.begin(115200); pinMode(TRIG_PIN, OUTPUT); pinMode(ECHO_PIN, INPUT); digitalWrite(TRIG_PIN, LOW); }
void loop() {
  digitalWrite(TRIG_PIN, LOW); delayMicroseconds(3); digitalWrite(TRIG_PIN, HIGH); delayMicroseconds(10); digitalWrite(TRIG_PIN, LOW);
  const unsigned long duration = pulseIn(ECHO_PIN, HIGH, 30000);
  if (!duration) Serial.println(-1);
  else { const float cm = duration * 0.0343f / 2.0f; if (cm >= 2 && cm <= 400) Serial.println(cm, 1); else Serial.println(-1); }
  delay(60);
}
