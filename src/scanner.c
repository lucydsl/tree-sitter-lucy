// Lucy's one line-based token: `=>` as the first thing on a line, which
// starts an immediate transition instead of continuing the transition on
// the line before. And `stop` where it is called, `stop(`, which is a
// keyword only there, so a state called stop is still a target. Everything
// else is in grammar.js.

#include "tree_sitter/parser.h"

#include <stdbool.h>

enum TokenType {
  IMMEDIATE_ARROW,
  STOP_KEYWORD,
};

static bool is_identifier_char(int32_t c) {
  return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') ||
    c == '_' || c == '$' || c >= 0xA1;
}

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
  if(!valid_symbols[IMMEDIATE_ARROW] && !valid_symbols[STOP_KEYWORD]) {
    return false;
  }
  // `=>` only after a line break: comments are the grammar's extras, so the
  // scanner is called again after one, at the line break that ends it.
  bool line_start = false;
  while(lexer->lookahead == ' ' || lexer->lookahead == '\t' || lexer->lookahead == '\r' || lexer->lookahead == '\n') {
    if(lexer->lookahead == '\n') {
      line_start = true;
    }
    lexer->advance(lexer, true);
  }
  if(valid_symbols[IMMEDIATE_ARROW] && line_start && lexer->lookahead == '=') {
    lexer->advance(lexer, false);
    if(lexer->lookahead != '>') {
      return false;
    }
    lexer->advance(lexer, false);
    lexer->result_symbol = IMMEDIATE_ARROW;
    return true;
  }
  if(valid_symbols[STOP_KEYWORD] && lexer->lookahead == 's') {
    const char *rest = "top";
    lexer->advance(lexer, false);
    for(const char *c = rest; *c; c++) {
      if(lexer->lookahead != *c) {
        return false;
      }
      lexer->advance(lexer, false);
    }
    if(is_identifier_char(lexer->lookahead)) {
      return false;
    }
    lexer->mark_end(lexer);
    while(lexer->lookahead == ' ' || lexer->lookahead == '\t') {
      lexer->advance(lexer, false);
    }
    if(lexer->lookahead != '(') {
      return false;
    }
    lexer->result_symbol = STOP_KEYWORD;
    return true;
  }
  return false;
}
