# Lo! Quiz — Testing a game by hand

Play a real game with a laptop, a TV and a few phones. Do this after any change to the screens
or the console, and before taking Lo! Quiz into the hall. It takes about 15 minutes.

Test the **built program**, not `bun run dev`: it is what runs in the hall, and only the build is
converted for older phones.

## 1. Set up

Stop `bun run dev` first: both use port 4747. Then, from the repository:

```bash
bun run build:console
mkdir -p ~/.local/share/lo-quiz/exercises
cp apps/console/sample/sample-exercise.json ~/.local/share/lo-quiz/exercises/
./dist/lo-quiz
```

The folder above is for Linux. For Windows and macOS see
[§7.2 of the specification](technical-spec.md#72-laptop-sqlite). The program also prints it when
it starts.

If the laptop has a firewall, phones can't connect until port 4747 is open. On Ubuntu:

```bash
sudo ufw allow 4747/tcp          # before the test
sudo ufw delete allow 4747/tcp   # afterwards
```

## 2. Start a game

The dashboard opens in your browser.

1. Choose **Set a new PIN**.
2. Type the Wi-Fi name and **Save**. Tick the host's agreement, then **Open lobby**.
3. Click **Open TV screen**, move that window to the TV and press **Full screen**.
4. Put the phones on the same Wi-Fi and scan the QR code.
5. Press **Start the quiz**. The sample has four questions.

With no spare phones, open the join address in private windows, one for each student.

## 3. What to check

| Do this | You should see |
| --- | --- |
| Scan the QR code | The join page opens |
| Join twice with the same number | The same student, not a second one |
| Answer on one phone only | The TV counts it; that phone says "Locked in" |
| Turn a phone's Wi-Fi off during a question | "Reconnecting…" within about 15 s |
| Tap an answer while it's off, then turn Wi-Fi back on | "Not sent yet", then the answer goes through if there is still time |
| Reload a phone | It comes back as the same student |
| Press `Ctrl+C` during a game, then run `./dist/lo-quiz` again | The game returns paused; press **Resume** |
| Set "After each question show" to statistics only | No correct answer on the TV or phones |
| Lock a phone for a minute, then unlock it | It catches up with the current screen |
| Play to the end | Group cards on the TV in finishing order; each phone shows its group's place |

## 4. Load test with simulated phones

To see whether the laptop copes with a full room, without 150 real phones:

```bash
bun run load-test        # 150 simulated phones; add a number for more or fewer
```

It starts a console of its own (with a temporary data folder, on port 4799, so it never touches
a real game), joins all the phones at once, plays the sample exercise and prints how long each
step took. It fails if a question reaches a phone more than 500 ms from when it reaches the TV, if
an answer is refused or lost, or if a phone misses the end.

It runs everything on one computer, so it tests the laptop and the program, **not the Wi-Fi**.
For the Wi-Fi, do the real-phone check in section 3 with as many phones as you can.

## 5. If a phone can't open the page

- Check it is on the same Wi-Fi and not using mobile data.
- Check the firewall step above.
- Some routers stop devices from seeing each other ("client isolation"). Try a phone's hotspot as
  the network to rule that out.

## 6. Reporting a problem

Say which phone (model and Android or iOS version), what you did, what you saw, and add a
screenshot. Use made-up names and numbers in screenshots.
