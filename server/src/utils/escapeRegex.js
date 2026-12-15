// Escapes characters with special meaning in a RegExp so user input is matched literally.
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = escapeRegex;
