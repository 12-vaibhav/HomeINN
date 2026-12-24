var app = angular.module('homeInnApp', ['ngRoute']);

app.config(['$routeProvider', function($routeProvider) {
    $routeProvider
        .when('/', {
            templateUrl: 'views/home.html',
            controller: 'MainController'
        })
        .when('/listings', {
            templateUrl: 'views/listings.html',
            controller: 'SearchController'
        })
        .when('/property/:id', {
            templateUrl: 'views/property-detail.html',
            controller: 'DetailController'
        })
        .when('/dashboard', {
            templateUrl: 'views/dashboard.html',
            controller: 'MainController'
        })
        .when('/add-property', {
            templateUrl: 'views/add-property.html',
            controller: 'AddController'
        })
        .when('/login', {
            templateUrl: 'views/login.html',
            controller: 'AuthController'
        })
        .otherwise({
            redirectTo: '/'
        });
}]);

app.run(['$rootScope', '$http', '$location', function($rootScope, $http, $location) {
    $rootScope.currentUser = null;

    $rootScope.checkSession = function() {
        $http.get('/api/session').then(function(res) {
            if (res.data && res.data.loggedIn) {
                $rootScope.currentUser = res.data.user;
            } else {
                $rootScope.currentUser = null;
            }
        }).catch(function() {
            $rootScope.currentUser = null;
        });
    };

    $rootScope.logout = function() {
        $http.post('/api/logout').then(function() {
            $rootScope.currentUser = null;
            $location.path('/login');
        });
    };

    $rootScope.checkSession();
}]);

app.controller('MainController', ['$scope', '$rootScope', function($scope, $rootScope) {
    $scope.appName = 'HomeINN';
    $scope.currentUser = $rootScope.currentUser;
}]);

app.controller('AuthController', ['$scope', '$rootScope', '$http', '$location', function($scope, $rootScope, $http, $location) {
    $scope.auth = {
        name: '',
        email: '',
        password: '',
        role: 'student'
    };
    $scope.errorMessage = '';

    $scope.login = function() {
        $scope.errorMessage = '';
        $http.post('/api/login', {
            email: $scope.auth.email,
            password: $scope.auth.password
        }).then(function(res) {
            if (res.data && res.data.user) {
                $rootScope.currentUser = res.data.user;
                $location.path(res.data.user.role === 'owner' ? '/add-property' : '/listings');
            }
        }).catch(function(err) {
            $scope.errorMessage = (err.data && err.data.message) || 'Login failed.';
        });
    };

    $scope.register = function() {
        $scope.errorMessage = '';
        $http.post('/api/register', $scope.auth).then(function() {
            $scope.login();
        }).catch(function(err) {
            $scope.errorMessage = (err.data && err.data.message) || 'Registration failed.';
        });
    };
}]);