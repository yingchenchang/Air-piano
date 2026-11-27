# AirPiano（AMB82mini 空氣鋼琴）

## 接線

| HC-SR04 | AMB82mini |
|---|---|
| VCC | 5V |
| GND | GND |
| TRIG | D2 |
| ECHO | D1（必須經 1kΩ / 2kΩ 分壓成 3.3V） |

> HC-SR04 的 ECHO 是 5V，禁止直接接到 AMB82mini GPIO。

## 使用

1. Arduino IDE 選 **AMB82-MINI**，開啟 `firmware/AirPiano/AirPiano.ino` 並燒錄。
2. 執行 `py main.py`，以 Chrome 或 Edge 開啟頁面。
3. 按「連接 AMB82mini」並選擇板子的序列埠。
4. 40～45 cm 是 Do，每靠近 5 cm 升一音，5～10 cm 是高音 Do。

選「小星星跟彈」，把手移到 5～45 cm 內任一音的距離並短暫停留，就會聽到對應的音。彈中畫面提示的目標音才會推進進度，第一個目標是 Do（約 42 cm）。相同音連續出現時，可以先把手移到 45 cm 以外，再移回來彈下一個音。

未連接板子時，可以用頁面滑桿模擬手掌距離。
