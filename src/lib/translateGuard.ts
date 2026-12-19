/**
 * Browser page translation (Chrome "Translate to Spanish", Google Translate) swaps React's text nodes
 * for its own <font> nodes. React later removes or inserts next to a node that is no longer there and
 * the page crashes with "Failed to execute 'removeChild' on 'Node'" (facebook/react#11538).
 * Runs before hydration (root layout, `beforeInteractive`) and skips that one impossible DOM step.
 */
export const translateGuardScript = `(function () {
  if (typeof Node !== "function" || !Node.prototype || Node.prototype.__ppTranslateGuard) return;
  Node.prototype.__ppTranslateGuard = true;
  var removeChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function (child) {
    if (child.parentNode !== this) return child;
    return removeChild.apply(this, arguments);
  };
  var insertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function (newNode, referenceNode) {
    if (referenceNode && referenceNode.parentNode !== this) return newNode;
    return insertBefore.apply(this, arguments);
  };
})();`;
