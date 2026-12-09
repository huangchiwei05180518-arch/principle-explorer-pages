from django.core.exceptions import TooManyFieldsSent
from django.http import JsonResponse
from .service import dispatch


def reply(body, status):
    response = JsonResponse(body, status=status, json_dumps_params={'ensure_ascii': False})
    response['Cache-Control'] = 'no-store'
    return response


def activity(request):
    if request.method != 'GET':
        response = reply({'error': '只接受GET'}, 405)
        response['Allow'] = 'GET'
        if request.method == 'HEAD':
            response.content = b''
        return response
    if len(request.META.get('QUERY_STRING', '')) > 2048:
        return reply({'error': '查詢過長'}, 400)
    try:
        query = request.GET
        if len(query) != 1 or 'people' not in query:
            return reply({'error': '需且只接受people參數'}, 400)
        values = query.getlist('people')
        if len(values) != 1:
            return reply({'error': 'people不可重複'}, 400)
    except TooManyFieldsSent:
        return reply({'error': '查詢欄位過多'}, 400)
    result = dispatch('GET', '/activity', values[0])
    return reply(result['body'], result['status'])


# Fixed teaching data, not reservations or user submissions.
from django.shortcuts import render
from django.http import HttpResponse, HttpResponseNotAllowed

CASES = {
    'normal': {'title': '週末觀星', 'items': ['外套', '水', '筆記本'], 'open': True},
    'empty': {'title': '待公布活動', 'items': [], 'open': False},
    'literal': {'title': '<b>觀星</b> & 月亮', 'items': ['<script>alert(1)</script>'], 'open': True},
}

def board(request):
    if request.method != 'GET':
        response = HttpResponseNotAllowed(['GET'])
    else:
        # Finite teaching fixture selector: no free-form user data enters context.
        if len(request.META.get('QUERY_STRING', '')) > 256:
            response = HttpResponse('查詢過長', status=400)
            response['Cache-Control'] = 'no-store'
            return response
        try:
            query = request.GET
        except TooManyFieldsSent:
            response = HttpResponse('查詢欄位過多', status=400)
            response['Cache-Control'] = 'no-store'
            return response
        values = query.getlist('case')
        if any(key != 'case' for key in query) or len(values) > 1:
            response = HttpResponse('只接受一個case', status=400)
        else:
            case = values[0] if values else 'normal'
            if case not in CASES:
                response = HttpResponse('未知情境', status=400)
            else:
                response = render(request, 'activities/board.html', CASES[case])
    response['Cache-Control'] = 'no-store'
    if request.method == 'HEAD':
        response.content = b''
    return response


from .models import ActivityRecord

def saved(request):
    if request.method != 'GET':
        response = HttpResponseNotAllowed(['GET'])
    elif request.META.get('QUERY_STRING', ''):
        response = HttpResponse('No query parameters accepted', status=400)
    else:
        response = render(request, 'activities/saved.html',
                          {'activities': ActivityRecord.objects.order_by('code')})
    response['Cache-Control'] = 'no-store'
    if request.method == 'HEAD':
        response.content = b''
    return response
