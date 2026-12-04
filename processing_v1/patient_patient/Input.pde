// Mouse input: buttons + drag & drop.

void mousePressed() {
  if (state == TITLE) {
    if (easyBtn.hit()) startGame(false);
    else if (hardBtn.hit()) startGame(true);
  } else if (state == PLAY) {
    if (player.dragged != null && player.heldByKey) player.drop(mouseX, mouseY);   // click to drop
    else player.pickUp(mouseX, mouseY);
  } else if (state == RESULT) {
    if (computerBtn.hit()) startComputer();
  } else if (state == COMPUTER) {
    if (slowBtn.hit()) compSpeed = 0.25;
    else if (x1Btn.hit()) compSpeed = 1;
    else if (x5Btn.hit()) compSpeed = 5;
  } else if (state == COMPARE) {
    if (nextBtn.hit()) state = END;
  } else if (state == END) {
    if (againBtn.hit()) state = TITLE;
  }
}

void mouseReleased() {
  if (state == PLAY && !player.heldByKey) player.drop(mouseX, mouseY);
}

// 1-6: grab the patient in that entrance spot.
// Point at a gap in the line first, then press the number = instant insert.
void keyPressed() {
  if (state == PLAY && key >= '1' && key <= '6') player.hotkey(key - '1', mouseX, mouseY);
  if (state == PLAY && key == ESC) key = 0;   // don't quit the sketch by accident
}
