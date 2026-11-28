// Lucy's one line-based token: `=>` as the first thing on a line, which
// starts an immediate transition instead of continuing the transition on
// the line before. Everything else is in grammar.js.

#include "tree_sitter/parser.h"

#include <stdbool.h>

enum TokenType {
  IMMEDIATE_ARROW,
};

void* tree_sitter_lucy_external_scanner_create(void) {
  return NULL;
}

void tree_sitter_lucy_external_scanner_destroy(void* payload) {
  (void)payload;
}

unsigned tree_sitter_lucy_external_scanner_serialize(void* payload, char* buffer) {
  (void)payload;
  (void)buffer;
  return 0;
}

void tree_sitter_lucy_external_scanner_deserialize(void* payload, const char* buffer, unsigned length) {
  (void)payload;
  (void)buffer;
  (void)length;
}

bool tree_sitter_lucy_external_scanner_scan(void* payload, TSLexer* lexer, const bool* valid_symbols) {
  (void)payload;
  if(!valid_symbols[IMMEDIATE_ARROW]) {
    return false;
  }
  // Only after a line break: comments are the grammar's extras, so the
  // scanner is called again after one, at the line break that ends it.
  bool line_start = false;
  while(lexer->lookahead == ' ' || lexer->lookahead == '\t' || lexer->lookahead == '\r' || lexer->lookahead == '\n') {
    if(lexer->lookahead == '\n') {
      line_start = true;
    }
    lexer->advance(lexer, true);
  }
  if(!line_start || lexer->lookahead != '=') {
    return false;
  }
  lexer->advance(lexer, false);
  if(lexer->lookahead != '>') {
    return false;
  }
  lexer->advance(lexer, false);
  lexer->result_symbol = IMMEDIATE_ARROW;
  return true;
}
