/**
 * @file Lucy: a language for finite state machines
 * @license BSD-2-Clause
 *
 * Follows the hand-written parser in liblucy (src/core/parser/), which is
 * the authority on the syntax, by way of lezer-lucy's grammar.
 *
 * Lucy is line-based in one place: a line that starts with `=>` is an
 * immediate transition, not more of the transition on the line before.
 * The external scanner (src/scanner.c) makes that `=>` a token of its own,
 * _immediate_arrow. It also makes `stop` a keyword only before a `(`, as
 * liblucy does, so a state called stop is still a target: _stop_keyword;
 * and `is` the same way: _is_keyword.
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// Keywords an event can be named, with on(name).
const KEYWORDS = ['use', 'machine', 'state', 'action', 'guard', 'assign', 'invoke', 'delay', 'spawn', 'send', 'view'];

const commaSep = rule => optional(seq(rule, repeat(seq(',', rule)), optional(',')));

module.exports = grammar({
  name: 'lucy',

  extras: $ => [/\s/, $.comment],

  externals: $ => [$._immediate_arrow, $._stop_keyword, $._is_keyword],

  word: $ => $.identifier,

  rules: {
    program: $ => repeat(choice(
      $.use_declaration,
      $.machine_declaration,
      $.action_declaration,
      $.guard_declaration,
      $.state_declaration,
    )),

    // use './util.js' { save, load }
    use_declaration: $ => seq('use', field('source', $.string), $.import_list),

    import_list: $ => seq('{', commaSep($.identifier), '}'),

    machine_declaration: $ => seq('machine', field('name', $.identifier), field('body', $.machine_body)),

    machine_body: $ => seq('{', repeat(choice(
      $.action_declaration,
      $.guard_declaration,
      $.event_declaration,
      $.input_declaration,
      $.state_declaration,
      $.view,
    )), '}'),

    // event name, event name(Type)
    event_declaration: $ => seq('event', field('name', $.identifier), optional($._type_annotation)),

    // input name, input name(Type), input label(string) = 'Untitled'
    input_declaration: $ => seq(
      'input',
      field('name', $.identifier),
      optional($._type_annotation),
      optional(seq('=', field('default', $._literal))),
    ),

    _type_annotation: $ => seq('(', field('type', alias($.identifier, $.type)), ')'),

    state_declaration: $ => seq(
      optional(field('modifier', choice('initial', 'final'))),
      'state',
      field('name', $.identifier),
      field('body', $.state_body),
    ),

    state_body: $ => seq('{', repeat(choice(
      $.transition,
      $.immediate_transition,
      $.invoke,
      $.machine_declaration,
      $.view,
    )), '}'),

    // invoke(fetchUser) { done => loaded }
    invoke: $ => seq('invoke', '(', field('service', $._reference), ')', field('body', $.invoke_body)),

    invoke_body: $ => seq('{', repeat(choice($.transition, $.spawn_input, $.spawn_symbol)), '}'),

    // action name = ..., at the top or in a machine.
    action_declaration: $ => seq('action', field('name', $.identifier), '=', field('value', choice(
      $._reference,
      $.assign,
      $.send,
      $.append,
      $.remove,
      $.clear,
      $.trim,
      $.stop,
    ))),

    guard_declaration: $ => seq('guard', field('name', $.identifier), '=', field('value', $._reference)),

    // Transitions

    // event => guard(:ok) => action(:save) => saved
    transition: $ => prec.right(seq(
      field('trigger', choice(
        alias($.identifier, $.event),
        $.on_event,
        $.delay,
        $.lifecycle,
      )),
      repeat1(seq('=>', $._step)),
    )),

    // A line that starts with =>, or a state's first transition when it is
    // on the same line as the state's {.
    immediate_transition: $ => prec.right(seq(
      choice(alias($._immediate_arrow, '=>'), '=>'),
      $._step,
      repeat(seq('=>', $._step)),
    )),

    // on(delay): an event named like a keyword.
    on_event: $ => seq('on', '(', field('name', alias(choice($.identifier, ...KEYWORDS), $.event)), ')'),

    // @entry, @exit
    lifecycle: $ => /@[a-zA-Z_$][a-zA-Z0-9_$]*/,

    delay: $ => seq('delay', '(', field('time', choice($.number, $._reference)), ')'),

    _step: $ => choice(
      $.guard,
      $.action,
      $.assign,
      $.send,
      $.append,
      $.remove,
      $.clear,
      $.trim,
      $.stop,
      $.identifier,
      $.target,
      $.transition_block,
    ),

    // go => { a => b }: steps that may span lines.
    transition_block: $ => seq('{', $._step, repeat(seq('=>', $._step)), '}'),

    // A nested state: red.walk
    target: $ => seq($.identifier, repeat1(seq('.', $.identifier))),

    // guard(:ok), guard(done), guard(event.data.ok), guard(!done),
    // guard(is(tabs, js))
    guard: $ => seq('guard', '(', choice($._reference, $.member, $.not, $.is), ')'),

    // is(js), is(live.compiling), is(tabs, js): true while the machine, or
    // the machine kept in a key, is in the state. `is` is the keyword only
    // before a `(`; the external scanner tells.
    is: $ => seq(
      alias($._is_keyword, 'is'), '(',
      optional(seq(field('key', alias($.identifier, $.key)), ',')),
      field('state', choice($.identifier, $.target)),
      ')',
    ),

    action: $ => seq('action', '(', $._reference, ')'),

    // assign(key), assign(key, fn), assign(key, 'text'), assign(key, spawn(x))
    assign: $ => seq('assign', '(', field('key', alias($.identifier, $.key)),
      optional(seq(',', field('value', choice($._value, $.spawn)))), ')'),

    spawn: $ => seq('spawn', '(', field('target', $._reference), ')', optional(field('body', $.spawn_body))),

    // What is given to what is spawned, one to a line.
    spawn_body: $ => seq('{', repeat(choice($.spawn_input, $.spawn_symbol)), '}'),

    // title = event.data
    spawn_input: $ => seq(field('name', alias($.identifier, $.key)), '=', field('value', $._value)),

    // :save = save
    spawn_symbol: $ => seq(field('name', $.symbol), '=', field('value', $._reference)),

    // append(todos, spawn(todoItem)), append(todos, each(event.data, spawn(todoItem)))
    append: $ => seq('append', '(', field('key', alias($.identifier, $.key)), ',', choice($.spawn, $.each), ')'),

    // each(context.items, spawn(row) { text = item.text }): a machine per
    // element of an array.
    each: $ => seq('each', '(', field('source', choice($.member, $._reference)), ',', $.spawn, ')'),

    // remove(todos, event.data)
    remove: $ => seq('remove', '(', field('key', alias($.identifier, $.key)), ',', $.member, ')'),

    // clear(todos)
    clear: $ => seq('clear', '(', field('key', alias($.identifier, $.key)), ')'),

    // trim(log, 200)
    trim: $ => seq('trim', '(', field('key', alias($.identifier, $.key)), ',', field('count', $.number), ')'),

    // stop(link): stops the machine a key holds. `stop` is the keyword only
    // before a `(`; the external scanner tells.
    stop: $ => seq(alias($._stop_keyword, 'stop'), '(', field('key', alias($.identifier, $.key)), ')'),

    // send(actor, event), send(parent, removed, self)
    send: $ => seq('send', '(',
      field('actor', $.identifier), ',',
      field('event', alias($.identifier, $.event)),
      optional(seq(',', field('data', $._value))),
      ')'),

    // event.data, context.key, event.data.user.name, item.text
    member: $ => seq(
      field('object', $.identifier),
      repeat1(seq('.', field('property', alias($.identifier, $.property)))),
    ),

    // !done, !event.data.ok, !is(js): the one operator, in guards and view
    // values.
    not: $ => seq('!', field('operand', choice($.identifier, $.member, $.is))),

    // A value is named, never computed: a literal, a path, or a reference.
    _value: $ => choice($._literal, $.member, $._reference),

    _literal: $ => choice($.string, $.number, $.boolean, $.null),

    boolean: $ => choice('true', 'false'),

    null: $ => 'null',

    _reference: $ => choice($.identifier, $.symbol),

    // Views

    // view { ... } in a machine, view(name) { ... } in a state.
    view: $ => seq(
      'view',
      optional(seq('(', field('part', $.identifier), ')')),
      '{',
      optional(field('content', $.view_content)),
      '}',
    ),

    // The markup, which editors highlight as HTML, with Lucy's values in it.
    view_content: $ => repeat1(choice($.markup, $.view_value)),

    markup: $ => /[^{}]+/,

    // {key}, {user.name}, {!running}, {is(js)}, {'text'}, {part(name)}
    view_value: $ => seq('{', choice(
      field('key', alias($.identifier, $.key)),
      $.member,
      $.not,
      $.is,
      $._literal,
      seq('part', '(', field('part', $.identifier), ')'),
    ), '}'),

    // Tokens

    identifier: $ => /[a-zA-Z_$¡-￿][a-zA-Z0-9_$¡-￿]*/,

    symbol: $ => /:[a-zA-Z_$][a-zA-Z0-9_$]*/,

    // 200, 2s, 1m, -1, 2.5
    number: $ => /-?\d+(\.\d+)?[sm]*/,

    string: $ => choice(
      seq('"', optional(token.immediate(/([^"\\\n]|\\.)+/)), '"'),
      seq('\'', optional(token.immediate(/([^'\\\n]|\\.)+/)), '\''),
    ),

    comment: $ => token(choice(
      seq('//', /[^\n]*/),
      seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/'),
    )),
  },
});

